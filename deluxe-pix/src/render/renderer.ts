import type { Project, Frame } from '../model';
import { buildPaletteLUT } from './palette';

// Stage 1: combine the visible layers of a frame into one array of palette indices.
// The result is still pure palette data, which is also what GIF export will need.
export function flattenFrame(project: Project, frame: Frame): Uint8Array
{
  const flattened = new Uint8Array(project.width * project.height);

  // Start fully transparent, so empty areas stay transparent
  flattened.fill(project.transparentIndex);

  // Bottom layer (index 0) first, so higher layers cover lower ones
  for (const layer of frame.layers)
  {
    if (layer.visible === false)
    {
      continue;
    }

    // TODO: layers with opacity below 1 will blend here, snapped to the palette

    for (let pixel = 0; pixel < layer.pixels.length; pixel++)
    {
      const paletteIndex = layer.pixels[pixel];

      if (paletteIndex === project.transparentIndex)
      {
        continue;
      }

      flattened[pixel] = paletteIndex;
    }
  }

  return flattened;
}

// Stage 2: turn an array of palette indices into RGBA pixels the canvas can show
export function indicesToImageData(project: Project, indices: Uint8Array): ImageData
{
  // A new ImageData starts fully transparent
  const image = new ImageData(project.width, project.height);
  const outputPixels = image.data;
  const paletteLookup = buildPaletteLUT(project.palette);

  for (let pixel = 0; pixel < indices.length; pixel++)
  {
    const paletteIndex = indices[pixel];

    if (paletteIndex === project.transparentIndex)
    {
      continue;
    }

    const outputPosition = pixel * 4;         // where this pixel goes in the image
    const palettePosition = paletteIndex * 4; // where its colour is in the lookup table

    outputPixels[outputPosition] = paletteLookup[palettePosition];         // red
    outputPixels[outputPosition + 1] = paletteLookup[palettePosition + 1]; // green
    outputPixels[outputPosition + 2] = paletteLookup[palettePosition + 2]; // blue
    outputPixels[outputPosition + 3] = 255;                                // alpha
  }

  return image;
}

export function drawFrame(context: CanvasRenderingContext2D, project: Project, frame: Frame)
{
  const indices = flattenFrame(project, frame);
  const image = indicesToImageData(project, indices);
  context.putImageData(image, 0, 0);
}