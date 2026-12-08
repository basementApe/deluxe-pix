import type { Project, Frame } from '../model';
import { buildPaletteLUT } from './palette';

export function compositeFrame(project: Project, frame: Frame): ImageData {
  const { width, height, transparentIndex } = project;
  const image = new ImageData(width, height); // starts fully transparent
  const out = image.data;
  const lut = buildPaletteLUT(project.palette);

  for (const layer of frame.layers)
  {
    if (!layer.visible) continue;
    const pixel = layer.pixels;

    for (let i = 0; i < pixel.length; i++) {
      const index = pixel[i];
      if (index === transparentIndex) continue;
      const outputPos = i * 4;   // position in the output
      const palettePos = index * 4; // position in the palette LUT
      out[outputPos]     = lut[palettePos];
      out[outputPos + 1] = lut[palettePos + 1];
      out[outputPos + 2] = lut[palettePos + 2];
      out[outputPos + 3] = 255;
    }
  }
  return image;
}

export function drawFrame(context: CanvasRenderingContext2D, project: Project, frame: Frame) {
  context.putImageData(compositeFrame(project, frame), 0, 0);
}