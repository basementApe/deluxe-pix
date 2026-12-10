import type { Layer } from './model';
import { requestRedraw } from './editorState';

// One undo step: the layer that changed, and copies of it before and after
interface HistoryEntry
{
  layer: Layer;
  pixelsBefore: Uint8Array;
  truecolorBefore: Uint8ClampedArray;
  pixelsAfter: Uint8Array;
  truecolorAfter: Uint8ClampedArray;
}

// Copies taken when a stroke starts
interface StrokeStart
{
  layer: Layer;
  pixels: Uint8Array;
  truecolor: Uint8ClampedArray;
}

const maximumEntries = 200;
const undoStack: HistoryEntry[] = [];
const redoStack: HistoryEntry[] = [];

let strokeStart: StrokeStart | null = null;

// Call when the mouse button goes down, before the tool runs
export function beginStroke(layer: Layer)
{
    // If the previous stroke never got its pointerup, record it now
    if (strokeStart !== null)
        endStroke();

// .slice() with no arguments makes a full copy of a typed array
  strokeStart =
  {
    layer: layer,
    pixels: layer.pixels.slice(),
    truecolor: layer.truecolor.slice(),
  };
}

// Call when the mouse button comes up, after the tool has finished
export function endStroke()
{
  if (strokeStart === null)
  {
    return;
  }

  const layer = strokeStart.layer;
  const pixelsChanged = arraysDiffer(strokeStart.pixels, layer.pixels);
  const truecolorChanged = arraysDiffer(strokeStart.truecolor, layer.truecolor);

  if (pixelsChanged || truecolorChanged)
  {
    const entry: HistoryEntry =
    {
      layer: layer,
      pixelsBefore: strokeStart.pixels,
      truecolorBefore: strokeStart.truecolor,
      pixelsAfter: layer.pixels.slice(),
      truecolorAfter: layer.truecolor.slice(),
    };

    undoStack.push(entry);

    // Forget the oldest step once the limit is reached
    if (undoStack.length > maximumEntries)
    {
      undoStack.shift();
    }

    // A new edit makes the old redo steps meaningless
    redoStack.length = 0;
  }

  strokeStart = null;
}

export function undo()
{
  const entry = undoStack.pop();

  if (entry === undefined)
  {
    return; // nothing to undo
  }

  // .set() copies the values into the layer's existing array
  entry.layer.pixels.set(entry.pixelsBefore);
  entry.layer.truecolor.set(entry.truecolorBefore);

  redoStack.push(entry);
  requestRedraw();
}

export function redo()
{
  const entry = redoStack.pop();

  if (entry === undefined)
  {
    return; // nothing to redo
  }

  entry.layer.pixels.set(entry.pixelsAfter);
  entry.layer.truecolor.set(entry.truecolorAfter);

  undoStack.push(entry);
  requestRedraw();
}

function arraysDiffer(first: Uint8Array | Uint8ClampedArray, second: Uint8Array | Uint8ClampedArray)
{
  for (let index = 0; index < first.length; index++)
  {
    if (first[index] !== second[index])
    {
      return true;
    }
  }

  return false;
}