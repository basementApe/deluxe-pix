import type { Tool } from './tool';
import { findBlendSlots } from '../paletteSlots';
import
{
  project,
  currentFrameIndex,
  currentLayerIndex,
  primaryColorIndex,
  secondaryColorIndex,
  requestRedraw,
  bucketOpacity,
  isTransparent,
} from '../editorState';
import type { Layer } from '../model';
import { blendPixel, prepareBlending, strokeBlender } from '../blending';

// What the bucket fills with
let colorIndex = 0;
let colorOpacity = 100;

// What the clicked pixel looked like before the fill
let targetIndex = 0;
let targetOpacity = 100;

// True if this pixel looks like the clicked one did, so it belongs to the area being filled
function isTarget(layer: Layer, position: number): boolean
{
  return layer.pixels[position] === targetIndex && layer.opacities[position] === targetOpacity;
}


function fillPixel(position: number): void
{
  const frame = project.value.frames[currentFrameIndex.value];
  const layer = frame.layers[currentLayerIndex.value];

  layer.pixels[position] = colorIndex;
  layer.opacities[position] = colorOpacity;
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
  targetIndex = layer.pixels[position];
  targetOpacity = layer.opacities[position];

  prepareBlending(strokeBlender, project.value.palette, findBlendSlots(project.value, colorIndex));
  let blended = blendPixel(strokeBlender, targetIndex, targetOpacity, colorIndex, colorOpacity);
  colorIndex = blended.slot;
  colorOpacity = blended.opacity;

  // Return immediately if the target and fill color are the same
  if (targetIndex === colorIndex && targetOpacity === colorOpacity)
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

      if (isTarget(layer, left))
      {
        fillPixel(left);
        fillList.push(left);
      }
    }

    // Right neighbour (not when we're in the last column)
    if (currentX < width - 1)
    {
      const right = current + 1;

      if (isTarget(layer, right))
      {
        fillPixel(right);
        fillList.push(right);
      }
    }

    // Up neighbour: one whole row back (not when we're in the top row)
    if (currentY > 0)
    {
      const up = current - width;

      if (isTarget(layer, up))
      {
        fillPixel(up);
        fillList.push(up);
      }
    }

    // Down neighbour: one whole row forward (not when we're in the bottom row)
    if (currentY < height - 1)
    {
      const down = current + width;

      if (isTarget(layer, down))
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
    if (isTransparent(colorIndex))
      colorOpacity = 100;
    else
      colorOpacity = bucketOpacity.value;
    floodFill(x, y);
  },

  onPointerMove(): void
  {
  },

  onPointerUp(): void
  {
  },
};