import type { Frame, Layer } from './model';
import { insertLayer, removeLayer } from './layerList';
import { triggerRef } from 'vue';
import { project, requestRedraw, setSelectedSlot } from './editorState';
import type { ColorButton } from './editorState';
import { applyPaletteMapping, reverseMapping } from './paletteMapping';

// Call when a different project is loaded: old steps point at the old project's layers
export function clearHistory(): void
{
  undoStack.length = 0;
  redoStack.length = 0;
  strokeStart = null;
}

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
  opacitiesBefore: Uint8Array;
  opacitiesAfter: Uint8Array;
  paletteBefore: string[];
  paletteAfter: string[];
}

// A palette edit: which slot, and its color before and after
interface PaletteEntry
{
  kind: 'palette';
  index: number;
  colorBefore: string;
  colorAfter: string;
}

// A palette rearrangement: the mapping, and whether pixels followed their colors.
// No pixel copies needed: undo just applies the reverse mapping.
interface PaletteMoveEntry
{
  kind: 'paletteMove';
  mapping: number[];
  remappedPixels: boolean;
}

// FreeColor took over an unused slot for a picked or edited color.
// Invisible on its own, so undo and redo treat it as part of the next visible step.
// It also remembers which slot the selected color was on, so undo brings that color back.
interface SlotTakeEntry
{
  kind: 'slotTake';
  index: number;
  colorBefore: string;
  colorAfter: string;
  button: ColorButton;
  selectedSlotBefore: number;
}

// A layer was added: which one, to which frame, and where in the list
interface LayerAddEntry
{
  kind: 'layerAdd';
  frame: Frame;
  layer: Layer;
  position: number;
}

// A layer was deleted: which one, from which frame, and where in the list it was.
// The entry keeps the whole layer, so undo can bring it back with everything on it.
interface LayerDeleteEntry
{
  kind: 'layerDelete';
  frame: Frame;
  layer: Layer;
  position: number;
}

// A layer got a new name
interface LayerRenameEntry
{
  kind: 'layerRename';
  layer: Layer;
  nameBefore: string;
  nameAfter: string;
}

interface LayerMoveEntry
{
  kind: 'layerMove';
  frame: Frame;
  layer: Layer;
  positionBefore: number;
  positionAfter: number;
}

// An undo step is one of these
type HistoryEntry = PixelEntry | PaletteEntry | PaletteMoveEntry | SlotTakeEntry | LayerAddEntry | LayerDeleteEntry | LayerRenameEntry | LayerMoveEntry;


// Full copies of the layer, taken when a stroke starts
interface StrokeStart
{
  layer: Layer;
  pixels: Uint8Array;
  opacities: Uint8Array;
  palette: string[];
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

  strokeStart =
  {
    layer: layer,
    pixels: layer.pixels.slice(),
    opacities: layer.opacities.slice(),
    palette: project.value.palette.slice(),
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
    const entry: PixelEntry =
    {
      kind: 'pixels',
      layer: layer,
      area: area,
      pixelsBefore: copyRegion(strokeStart.pixels, area),
      pixelsAfter: copyRegion(layer.pixels, area),
      opacitiesBefore: copyRegion(strokeStart.opacities, area),
      opacitiesAfter: copyRegion(layer.opacities, area),
      paletteBefore: strokeStart.palette,
      paletteAfter: project.value.palette.slice(),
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

// Call when FreeColor writes a colour into an unused slot, before the selection moves to it
export function recordSlotTake(index: number, colorBefore: string, colorAfter: string, button: ColorButton, selectedSlotBefore: number): void
{
  const entry: SlotTakeEntry =
  {
    kind: 'slotTake',
    index: index,
    colorBefore: colorBefore,
    colorAfter: colorAfter,
    button: button,
    selectedSlotBefore: selectedSlotBefore,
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

// Call after adding a layer
export function recordLayerAdd(frame: Frame, layer: Layer, position: number): void
{
  const entry: LayerAddEntry =
  {
    kind: 'layerAdd',
    frame: frame,
    layer: layer,
    position: position,
  };

  addToHistory(entry);
}

// Call after deleting a layer
export function recordLayerDelete(frame: Frame, layer: Layer, position: number): void
{
  const entry: LayerDeleteEntry =
  {
    kind: 'layerDelete',
    frame: frame,
    layer: layer,
    position: position,
  };

  addToHistory(entry);
}

// Call after renaming a layer
export function recordLayerRename(layer: Layer, nameBefore: string, nameAfter: string): void
{
  const entry: LayerRenameEntry =
  {
    kind: 'layerRename',
    layer: layer,
    nameBefore: nameBefore,
    nameAfter: nameAfter,
  };

  addToHistory(entry);
}

export function recordLayerMove(frame: Frame, layer: Layer, positionBefore: number, positionAfter: number):void
{
  const entry: LayerMoveEntry = 
  {
    kind: 'layerMove',
    frame: frame,
    layer: layer,
    positionBefore: positionBefore,
    positionAfter: positionAfter
  }

  addToHistory(entry);
}

// ---------- Undo / redo ----------

function isSlotTake(entry: HistoryEntry): boolean
{
  return entry.kind === 'slotTake';
}

// Reverses one entry (what undo() used to do for a single step)
function undoEntry(entry: HistoryEntry): void
{
  if (entry.kind === 'pixels')
  {
    pasteRegion(entry.layer.pixels, entry.area, entry.pixelsBefore);
    pasteRegion(entry.layer.opacities, entry.area, entry.opacitiesBefore);
    project.value.palette = entry.paletteBefore.slice();
    triggerRef(project);
    requestRedraw();
  }
  else if (entry.kind === 'palette')
  {
    project.value.palette[entry.index] = entry.colorBefore;
    triggerRef(project);
  }
  else if (entry.kind === 'slotTake')
  {
    // The slot gets its old colour back, and the selection returns to where it was
    project.value.palette[entry.index] = entry.colorBefore;
    setSelectedSlot(entry.button, entry.selectedSlotBefore);
    triggerRef(project);
  }
  else if (entry.kind === 'layerAdd')
  {
    removeLayer(entry.frame, entry.position);
  }
  else if (entry.kind === 'layerDelete')
  {
    insertLayer(entry.frame, entry.layer, entry.position);
  }
  else if (entry.kind === 'layerRename')
  {
    entry.layer.name = entry.nameBefore;
    triggerRef(project);
  }
  else if (entry.kind === 'layerMove')
  {
    removeLayer(entry.frame, entry.positionAfter);
    insertLayer(entry.frame, entry.layer, entry.positionBefore);
  }
  else
  {
    // 'paletteMove': put every colour (and, if they moved, every pixel) back
    applyPaletteMapping(reverseMapping(entry.mapping), entry.remappedPixels);
  }
}

// Repeats one entry (what redo() used to do for a single step)
function redoEntry(entry: HistoryEntry): void
{
  if (entry.kind === 'pixels')
  {
    pasteRegion(entry.layer.pixels, entry.area, entry.pixelsAfter);
    pasteRegion(entry.layer.opacities, entry.area, entry.opacitiesAfter);
    project.value.palette = entry.paletteAfter.slice();
    triggerRef(project);
    requestRedraw();
  }
  else if (entry.kind === 'palette')
  {
    project.value.palette[entry.index] = entry.colorAfter;
    triggerRef(project);
  }
  else if (entry.kind === 'slotTake')
  {
    project.value.palette[entry.index] = entry.colorAfter;
    setSelectedSlot(entry.button, entry.index);
    triggerRef(project);
  }
  else if (entry.kind === 'layerAdd')
  {
    insertLayer(entry.frame, entry.layer, entry.position);
  }
  else if (entry.kind === 'layerDelete')
  {
    removeLayer(entry.frame, entry.position);
  }
  else if (entry.kind === 'layerRename')
  {
    entry.layer.name = entry.nameAfter;
    triggerRef(project);
  }
  else if (entry.kind === 'layerMove')
  {
    removeLayer(entry.frame, entry.positionBefore);
    insertLayer(entry.frame, entry.layer, entry.positionAfter);
  }
  else
  {
    applyPaletteMapping(entry.mapping, entry.remappedPixels);
  }
}

export function undo(): void
{
  // 1. Undo entries until one visible step has been undone.
  //    Slot takes on top of it (colours picked but not used yet) go along with it.
  while (undoStack.length > 0)
  {
    const entry = undoStack.pop();

    if (entry === undefined)
    {
      return;
    }

    undoEntry(entry);
    redoStack.push(entry);

    if (isSlotTake(entry) === false)
    {
      break;    // a visible step has been undone: stop here
    }
  }

  // 2. Slot takes directly below that step were the picks it used, so they are undone with it
  while (undoStack.length > 0 && isSlotTake(undoStack[undoStack.length - 1]))
  {
    const entry = undoStack.pop();

    if (entry === undefined)
    {
      return;
    }

    undoEntry(entry);
    redoStack.push(entry);
  }
}

export function redo(): void
{
  // The mirror image of undo(): slot takes first, then one visible step, then any slot takes right after it
  while (redoStack.length > 0)
  {
    const entry = redoStack.pop();

    if (entry === undefined)
    {
      return;
    }

    redoEntry(entry);
    undoStack.push(entry);

    if (isSlotTake(entry) === false)
    {
      break;
    }
  }

  while (redoStack.length > 0 && isSlotTake(redoStack[redoStack.length - 1]))
  {
    const entry = redoStack.pop();

    if (entry === undefined)
    {
      return;
    }

    redoEntry(entry);
    undoStack.push(entry);
  }
}


// ---------- Rectangle helpers ----------

// Finds the smallest rectangle that contains every changed pixel.
// Returns null if nothing changed.
function findChangedArea(start: StrokeStart, layer: Layer): Area | null
{
  const imageWidth = project.value.width;
  const imageHeight = project.value.height;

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
      // a pixel has changed if its slot or its opacity has
      const slotChanged = start.pixels[pixel] !== layer.pixels[pixel];
      const opacityChanged = start.opacities[pixel] !== layer.opacities[pixel];
      const changed = slotChanged || opacityChanged;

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
function copyRegion(source: Uint8Array, area: Area): Uint8Array
{
  const imageWidth = project.value.width;
  const region = new Uint8Array(area.width * area.height);
  let regionPosition = 0;

  for (let y = area.top; y < area.top + area.height; y++)
  {
    for (let x = area.left; x < area.left + area.width; x++)
    {
      region[regionPosition] = source[y * imageWidth + x];
      regionPosition++;
    }
  }

  return region;
}

// The reverse of copyRegion: writes a small rectangle back into a full-size layer array
function pasteRegion(target: Uint8Array, area: Area, region: Uint8Array): void
{
  const imageWidth = project.value.width;
  let regionPosition = 0;

  for (let y = area.top; y < area.top + area.height; y++)
  {
    for (let x = area.left; x < area.left + area.width; x++)
    {
      target[y * imageWidth + x] = region[regionPosition];
      regionPosition++;
    }
  }
}