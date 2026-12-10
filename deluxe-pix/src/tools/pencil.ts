import type { Tool } from './tool';
import
{
  project,
  currentFrameIndex,
  currentLayerIndex,
  primaryColorIndex,
  secondaryColorIndex,
  requestRedraw,
} from '../editorState';

let colorIndex = 0;
let isDrawing = false;
let lastX = 0;
let lastY = 0;

function paintPixel(x: number, y: number)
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

  // Already the right colour, so nothing to do
  if (layer.pixels[position] === colorIndex)
    return;

  layer.pixels[position] = colorIndex;
  requestRedraw();
}

export const pencilTool: Tool =
{
  onPointerDown(x: number, y: number, button: string)
  {
    colorIndex = button == 'secondary' ? secondaryColorIndex.value : primaryColorIndex.value;
    isDrawing = true;
    paintPixel(x, y);
    lastX = x;
    lastY = y;
  },

  onPointerMove(x: number, y: number)
  {
    if (isDrawing === false)
      return;

    let distX = Math.abs(x - lastX);
    let distY = Math.abs(y - lastY);
    let steps = Math.max(distX, distY);

    let pointX = lastX;
    let pointY = lastY;

    for (let s = 1; s <= steps; s++)    // 1st pixel already got painted, so start at step 1. <= ensures the final step lands on the current pixel
    {
      pointX -= Math.sign(pointX - x);
      pointY -= Math.sign(pointY - y);
      paintPixel(pointX, pointY);
    }
    lastX = x;
    lastY = y;
  },

  onPointerUp()
  {
    isDrawing = false;
  },
};