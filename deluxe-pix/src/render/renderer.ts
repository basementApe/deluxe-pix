import type { Project, Frame } from '../model';
import { buildPaletteLUT } from './palette';

export function compositeFrame(project: Project, frame: Frame): ImageData
{
  // A new ImageData starts fully transparent
  const image = new ImageData(project.width, project.height);
  const outputPixels = image.data;
  const paletteLookup = buildPaletteLUT(project.palette);

  // Draw layers from bottom (index 0) to top, so higher layers cover lower ones
  for (const layer of frame.layers)
  {
    if (layer.visible === false)
    {
      continue;
    }

    for (let pixel = 0; pixel < layer.pixels.length; pixel++)
    {
      const paletteIndex = layer.pixels[pixel];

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
  }

  return image;
}

export function drawFrame(context: CanvasRenderingContext2D, project: Project, frame: Frame)
{
  const image = compositeFrame(project, frame);
  context.putImageData(image, 0, 0);
}