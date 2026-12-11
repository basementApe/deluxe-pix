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


function fillPixel(position: number): void
{
  const frame = project.value.frames[currentFrameIndex.value];
  const layer = frame.layers[currentLayerIndex.value];

  layer.pixels[position] = colorIndex;

  // Remove any true-colour override, so the pixel shows its new palette colour.
  // Each pixel has four values (R, G, B, A), so its data starts at position * 4.
  // pencil and eraser will need these lines too in future
  if (layer.truecolor !== null)
  {
    layer.truecolor[position * 4] = 0;
    layer.truecolor[position * 4 + 1] = 0;
    layer.truecolor[position * 4 + 2] = 0;
    layer.truecolor[position * 4 + 3] = 0;
  }
}

function floodFill(x: number, y: number): void
{
  const fillList: number[] = [];
  const width = project.value.width;
  const height = project.value.height;
  const frame = project.value.frames[currentFrameIndex.value];
  const layer = frame.layers[currentLayerIndex.value];

  // Ignore positions outside the image
  if (x < 0 || y < 0 || x >= width || y >= height)
    return;

  const position = y * width + x;
  const targetIndex = layer.pixels[position];

  // Return immediately if the target and fill color are the same
  if (targetIndex === colorIndex)
    return;

  fillPixel(position);
  fillList.push(position);

  // loop goes here
  while (fillList.length > 0)
  {
    const current = fillList.pop();     // entry is removed as it's assigned to current
    if (current === undefined)
        break;

    const currentX = current % width;
    const currentY = Math.floor(current / width);

    // Left neighbour (not when we're in the first column)
    if (currentX > 0)
    {
      const left = current - 1;

      if (layer.pixels[left] === targetIndex)
      {
        fillPixel(left);
        fillList.push(left);
      }
    }

    // Right neighbour (not when we're in the last column)
    if (currentX < width - 1)
    {
      const right = current + 1;

      if (layer.pixels[right] === targetIndex)
      {
        fillPixel(right);
        fillList.push(right);
      }
    }

    // Up neighbour: one whole row back (not when we're in the top row)
    if (currentY > 0)
    {
      const up = current - width;

      if (layer.pixels[up] === targetIndex)
      {
        fillPixel(up);
        fillList.push(up);
      }
    }

    // Down neighbour: one whole row forward (not when we're in the bottom row)
    if (currentY < height - 1)
    {
      const down = current + width;

      if (layer.pixels[down] === targetIndex)
      {
        fillPixel(down);
        fillList.push(down);
      }
    }
  }
  // end loop

  requestRedraw();
}

export const bucketTool: Tool =
{
  onPointerDown(x: number, y: number, button: string): void
  {
    colorIndex = button === 'secondary' ? secondaryColorIndex.value : primaryColorIndex.value;
    floodFill(x, y);
  },

  onPointerMove(): void
  {
  },

  onPointerUp(): void
  {
  },
};