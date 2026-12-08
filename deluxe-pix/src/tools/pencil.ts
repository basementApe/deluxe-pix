import type { Tool } from './tool';
import
{
  project,
  currentFrameIndex,
  currentLayerIndex,
  primaryColorIndex,
  requestRedraw,
} from '../editorState';

let isDrawing = false;

function paintPixel(x: number, y: number)
{
  const width = project.value.width;
  const height = project.value.height;

  // Ignore positions outside the image (possible while dragging past the edge)
  if (x < 0 || y < 0 || x >= width || y >= height)
  {
    return;
  }

  const frame = project.value.frames[currentFrameIndex.value];
  const layer = frame.layers[currentLayerIndex.value];

  // Pixels are stored row after row: skip y full rows, then move x steps in
  const position = y * width + x;

  // Already the right colour, so nothing to do
  if (layer.pixels[position] === primaryColorIndex.value)
  {
    return;
  }

  layer.pixels[position] = primaryColorIndex.value;
  requestRedraw();
}

export const pencilTool: Tool =
{
  onPointerDown(x: number, y: number)
  {
    isDrawing = true;
    paintPixel(x, y);
  },

  onPointerMove(x: number, y: number)
  {
    if (isDrawing === false)
    {
      return;
    }

    paintPixel(x, y);
  },

  onPointerUp()
  {
    isDrawing = false;
  },
};