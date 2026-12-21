import type { Tool } from './tool';
import
{
  project,
  currentFrameIndex,
  currentLayerIndex,
  primaryColorIndex,
  secondaryColorIndex,
  requestRedraw,
  pencilSize,
  isTransparent,
  pencilOpacity,
} from '../editorState';

let colorIndex = 0;
let colorOpacity = 100;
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

  // Already the right colour at the same opacity, so nothing to do
  if (layer.pixels[position] === colorIndex && layer.opacities[position] === colorOpacity)
    return;

  layer.pixels[position] = colorIndex;
  layer.opacities[position] = colorOpacity;
  requestRedraw();
}

// Paints a square of brushSize × brushSize pixels around (x, y)
function paintBrush(x: number, y: number): void
{
  const size = pencilSize.value;

  // How far left and up of the pointer the square starts
  const offset = Math.floor(size / 2);
  const left = x - offset;
  const top = y - offset;

  for (let brushY = top; brushY < top + size; brushY++)
  {
    for (let brushX = left; brushX < left + size; brushX++)
    {
      paintPixel(brushX, brushY);
    }
  }
}

export const pencilTool: Tool =
{
  onPointerDown(x: number, y: number, button: string)
  {
    colorIndex = button == 'secondary' ? secondaryColorIndex.value : primaryColorIndex.value;
    if (isTransparent(colorIndex))
      colorOpacity = 100;
    else
      colorOpacity = pencilOpacity.value;
    isDrawing = true;
    paintBrush(x, y);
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
      paintBrush(pointX, pointY);
    }
    lastX = x;
    lastY = y;
  },

  onPointerUp()
  {
    isDrawing = false;
  },
};