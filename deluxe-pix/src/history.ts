import type { Layer } from './model';
import { triggerRef } from 'vue';
import { project, requestRedraw } from './editorState';
import { applyPaletteMapping, reverseMapping } from './paletteMapping';

// Undo steps: 

// A rectangle within the image, in pixels
interface Area
{
  left: number;
  top: number;
  width: number;
  height: number;
}

// A pixel edit: the rectangle that changed, before and after.
// The true-colour fields are null when the layer has no true-colour buffer.
interface PixelEntry
{
  kind: 'pixels';
  layer: Layer;
  area: Area;
  pixelsBefore: Uint8Array;
  pixelsAfter: Uint8Array;
  truecolorBefore: Uint8Array | null;
  truecolorAfter: Uint8Array | null;
}

// A palette edit: which slot, and its color before and after
interface PaletteEntry
{
  kind: 'palette';
  index: number;
  colorBefore: string;
  colorAfter: string;
}

// A palette rearrangement: the mapping, and whether pixels followed their colours.
// No pixel copies needed: undo just applies the reverse mapping.
interface PaletteMoveEntry
{
  kind: 'paletteMove';
  mapping: number[];
  remappedPixels: boolean;
}

// An undo step is one of these
type HistoryEntry = PixelEntry | PaletteEntry | PaletteMoveEntry;


// Full copies of the layer, taken when a stroke starts
interface StrokeStart
{
  layer: Layer;
  pixels: Uint8Array;
  truecolor: Uint8ClampedArray | null;
}

const maximumEntries = 200;
const undoStack: HistoryEntry[] = [];
const redoStack: HistoryEntry[] = [];

let strokeStart: StrokeStart | null = null;


// ---------- Recording ----------

function addToHistory(entry: HistoryEntry): void
{
  undoStack.push(entry);

  // Forget the oldest step once the limit is reached
  if (undoStack.length > maximumEntries)
  {
    undoStack.shift();
  }

  // A new edit makes the old redo steps meaningless
  redoStack.length = 0;
}

// Call when the mouse button goes down, before the tool runs
export function beginStroke(layer: Layer): void
{
  // If the previous stroke never got its pointerup, record it now
  if (strokeStart !== null)
  {
    endStroke();
  }

  let truecolorCopy: Uint8ClampedArray | null = null;

  if (layer.truecolor !== null)
  {
    truecolorCopy = layer.truecolor.slice();
  }

  strokeStart =
  {
    layer: layer,
    pixels: layer.pixels.slice(),
    truecolor: truecolorCopy,
  };
}

// Call when the mouse button comes up, after the tool has finished
export function endStroke(): void
{
  if (strokeStart === null)
  {
    return;
  }

  const layer = strokeStart.layer;
  const area = findChangedArea(strokeStart, layer);

  // Only record a step if something actually changed
  if (area !== null)
  {
    let truecolorBefore: Uint8Array | null = null;
    let truecolorAfter: Uint8Array | null = null;

    if (layer.truecolor !== null)
    {
      if (strokeStart.truecolor !== null)
      {
        truecolorBefore = copyRegion(strokeStart.truecolor, area, 4);
      }
      else
      {
        // The buffer was created during this stroke. Before that, the area
        // had no overrides, which is the same as all zeros.
        truecolorBefore = new Uint8Array(area.width * area.height * 4);
      }

      truecolorAfter = copyRegion(layer.truecolor, area, 4);
    }

    const entry: PixelEntry =
    {
      kind: 'pixels',
      layer: layer,
      area: area,
      pixelsBefore: copyRegion(strokeStart.pixels, area, 1),
      pixelsAfter: copyRegion(layer.pixels, area, 1),
      truecolorBefore: truecolorBefore,
      truecolorAfter: truecolorAfter,
    };

    addToHistory(entry);
  }

  strokeStart = null;
}

// Call after changing a palette colour
export function recordPaletteChange(index: number, colorBefore: string, colorAfter: string): void
{
  const entry: PaletteEntry =
  {
    kind: 'palette',
    index: index,
    colorBefore: colorBefore,
    colorAfter: colorAfter,
  };

  addToHistory(entry);
}

// Call after applyPaletteMapping
export function recordPaletteMove(mapping: number[], remappedPixels: boolean): void
{
  const entry: PaletteMoveEntry =
  {
    kind: 'paletteMove',
    mapping: mapping,
    remappedPixels: remappedPixels,
  };

  addToHistory(entry);
}


// ---------- Undo / redo ----------

export function undo(): void
{
  const entry = undoStack.pop();

  if (entry === undefined)
  {
    return; // nothing to undo
  }

  if (entry.kind === 'pixels')
  {
    pasteRegion(entry.layer.pixels, entry.area, 1, entry.pixelsBefore);

    if (entry.truecolorBefore !== null && entry.layer.truecolor !== null)
    {
      pasteRegion(entry.layer.truecolor, entry.area, 4, entry.truecolorBefore);
    }

    requestRedraw();
  }
  else if (entry.kind === 'palette')
  {
    project.value.palette[entry.index] = entry.colorBefore;
    triggerRef(project);
  }
  else
  {
    // 'paletteMove': put every colour (and, if they moved, every pixel) back
    applyPaletteMapping(reverseMapping(entry.mapping), entry.remappedPixels);
  }

  redoStack.push(entry);
}

export function redo(): void
{
  const entry = redoStack.pop();

  if (entry === undefined)
  {
    return; // nothing to redo
  }

  if (entry.kind === 'pixels')
  {
    pasteRegion(entry.layer.pixels, entry.area, 1, entry.pixelsAfter);

    if (entry.truecolorAfter !== null && entry.layer.truecolor !== null)
    {
      pasteRegion(entry.layer.truecolor, entry.area, 4, entry.truecolorAfter);
    }

    requestRedraw();
  }
  else if (entry.kind === 'palette')
  {
    project.value.palette[entry.index] = entry.colorAfter;
    triggerRef(project);
  }
  else
  {
    applyPaletteMapping(entry.mapping, entry.remappedPixels);
  }

  undoStack.push(entry);
}


// ---------- Rectangle helpers ----------

// A missing true-colour buffer counts as all zeros (no overrides)
function getTruecolorValue(truecolor: Uint8ClampedArray | null, position: number): number
{
  if (truecolor === null)
  {
    return 0;
  }

  return truecolor[position];
}

// Finds the smallest rectangle that contains every changed pixel.
// Returns null if nothing changed.
function findChangedArea(start: StrokeStart, layer: Layer): Area | null
{
  const imageWidth = project.value.width;
  const imageHeight = project.value.height;

  // Only compare true colour if at least one of the two versions has a buffer
  const checkTruecolor = start.truecolor !== null || layer.truecolor !== null;

  // Start "inside out", so the first changed pixel sets all four edges
  let left = imageWidth;
  let top = imageHeight;
  let right = -1;
  let bottom = -1;

  for (let y = 0; y < imageHeight; y++)
  {
    for (let x = 0; x < imageWidth; x++)
    {
      const pixel = y * imageWidth + x;
      let changed = start.pixels[pixel] !== layer.pixels[pixel];

      if (changed === false && checkTruecolor)
      {
        // Compare the pixel's four RGBA values
        for (let channel = 0; channel < 4; channel++)
        {
          const position = pixel * 4 + channel;

          if (getTruecolorValue(start.truecolor, position) !== getTruecolorValue(layer.truecolor, position))
          {
            changed = true;
          }
        }
      }

      if (changed)
      {
        if (x < left)
        {
          left = x;
        }
        if (x > right)
        {
          right = x;
        }
        if (y < top)
        {
          top = y;
        }
        if (y > bottom)
        {
          bottom = y;
        }
      }
    }
  }

  // right is still -1 if no pixel changed
  if (right === -1)
  {
    return null;
  }

  const area: Area =
  {
    left: left,
    top: top,
    width: right - left + 1,
    height: bottom - top + 1,
  };

  return area;
}

// Copies a rectangle out of a full-size layer array into a new, smaller array.
// valuesPerPixel is 1 for palette indices and 4 for RGBA true colour.
function copyRegion(source: Uint8Array | Uint8ClampedArray, area: Area, valuesPerPixel: number): Uint8Array
{
  const imageWidth = project.value.width;
  const region = new Uint8Array(area.width * area.height * valuesPerPixel);
  let regionPosition = 0;

  for (let y = area.top; y < area.top + area.height; y++)
  {
    for (let x = area.left; x < area.left + area.width; x++)
    {
      const sourcePosition = (y * imageWidth + x) * valuesPerPixel;

      for (let value = 0; value < valuesPerPixel; value++)
      {
        region[regionPosition] = source[sourcePosition + value];
        regionPosition++;
      }
    }
  }

  return region;
}

// The reverse of copyRegion: writes a small rectangle back into a full-size layer array
function pasteRegion(target: Uint8Array | Uint8ClampedArray, area: Area, valuesPerPixel: number, region: Uint8Array): void
{
  const imageWidth = project.value.width;
  let regionPosition = 0;

  for (let y = area.top; y < area.top + area.height; y++)
  {
    for (let x = area.left; x < area.left + area.width; x++)
    {
      const targetPosition = (y * imageWidth + x) * valuesPerPixel;

      for (let value = 0; value < valuesPerPixel; value++)
      {
        target[targetPosition + value] = region[regionPosition];
        regionPosition++;
      }
    }
  }
}