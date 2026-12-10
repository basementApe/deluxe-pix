import type { Tool } from './tool';
import
{
  project,
  currentFrameIndex,
  currentLayerIndex,
  primaryColorIndex,
  secondaryColorIndex,
} from '../editorState';

let isDrawing = false;
let targetSlot: 'primary' | 'secondary' = 'primary';

function samplePixel(x: number, y: number)
{
  const width = project.value.width;
  const height = project.value.height;

  // Ignore positions outside the image (possible while dragging past the edge)
  if (x < 0 || y < 0 || x >= width || y >= height)
    return;

  const frame = project.value.frames[currentFrameIndex.value];
  const layer = frame.layers[currentLayerIndex.value];

  // Pixels are stored row after row: skip y full rows, then move x steps in
  const position = y * width + x;

  // If transparent then leave. TODO: Check underlaying layers and sample eventual colors from those.
  if (layer.pixels[position] === project.value.transparentIndex)
    return;

  if (targetSlot === 'secondary')
  {
    secondaryColorIndex.value = layer.pixels[position];
  }
  else
  {
    primaryColorIndex.value = layer.pixels[position];
  }
}

export const eyedropperTool: Tool =
{
  onPointerDown(x: number, y: number, button: 'primary' | 'secondary')
  {
    targetSlot = button;
    isDrawing = true;
    samplePixel(x, y);
  },

  onPointerMove(x: number, y: number)
  {
    if (isDrawing === false)
      return;

    samplePixel(x, y);
  },

  onPointerUp()
  {
    isDrawing = false;
  },
};
