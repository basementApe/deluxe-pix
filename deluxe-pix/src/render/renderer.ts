import type { Project, Frame } from '../model';
import { buildPaletteLUT } from './palette';
import { blendPixel, prepareBlending, screenBlender } from '../blending';
import { findBlendSlots } from '../paletteSlots';

// A frame with its layers combined: one slot and one opacity (1 to 100) per pixel
export interface FlattenedFrame
{
  pixels: Uint8Array;
  opacities: Uint8Array;
}

// Stage 1: combine the visible layers of a frame.
// The result is still pure palette data, which is also what GIF export will need.
export function flattenFrame(project: Project, frame: Frame): FlattenedFrame
{
  const pixelCount = project.width * project.height;

  const flattened: FlattenedFrame =
  {
    // Start fully transparent, so empty areas stay transparent
    pixels: new Uint8Array(pixelCount).fill(project.transparentIndex),
    opacities: new Uint8Array(pixelCount).fill(100),
  };

    // In FreeColor, only colours the image uses may appear.
  // findBlendSlots wants a paint colour too. Nobody is painting here, so it gets
  // the transparent slot, which it always leaves out.
  prepareBlending(screenBlender, project.palette, findBlendSlots(project, project.transparentIndex));

  // Bottom layer (index 0) first, so higher layers cover lower ones
  for (const layer of frame.layers)
  {
    if (layer.visible === false)
    {
      continue;
    }

    for (let pixel = 0; pixel < pixelCount; pixel++)
    {
      const slot = layer.pixels[pixel];

      if (slot === project.transparentIndex)
      {
        continue;
      }

      // A 50% pixel on a 50% layer ends up at 25%
      const opacity = Math.round(layer.opacities[pixel] * layer.opacity / 100);
      if (opacity < 1)
        continue;

      let blended = blendPixel(screenBlender, flattened.pixels[pixel], flattened.opacities[pixel], slot, opacity);
      flattened.pixels[pixel] = blended.slot;
      flattened.opacities[pixel] = blended.opacity;
    }
  }

  return flattened;
}

// Stage 2: turn an array of palette indices into RGBA pixels the canvas can show
export function indicesToImageData(project: Project, flattened: FlattenedFrame): ImageData
{
  // A new ImageData starts fully transparent
  const image = new ImageData(project.width, project.height);
  const outputPixels = image.data;
  const paletteLookup = buildPaletteLUT(project.palette);

  for (let pixel = 0; pixel < flattened.pixels.length; pixel++)
  {
    const paletteIndex = flattened.pixels[pixel];

    if (paletteIndex === project.transparentIndex)
    {
      continue;
    }

    const outputPosition = pixel * 4;         // where this pixel goes in the image
    const palettePosition = paletteIndex * 4; // where its colour is in the lookup table

    outputPixels[outputPosition] = paletteLookup[palettePosition];         // red
    outputPixels[outputPosition + 1] = paletteLookup[palettePosition + 1]; // green
    outputPixels[outputPosition + 2] = paletteLookup[palettePosition + 2]; // blue
    outputPixels[outputPosition + 3] = Math.round(flattened.opacities[pixel] / 100 * 255);   // alpha: our 0–100 turned into 0–255
  }

  return image;
}

export function drawFrame(context: CanvasRenderingContext2D, project: Project, frame: Frame)
{
  const indices = flattenFrame(project, frame);
  const image = indicesToImageData(project, indices);
  context.putImageData(image, 0, 0);
}