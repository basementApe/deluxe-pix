import type { Project } from './model';
import { defaultPalette } from './defaultPalette';

// The palette choices in the New dialog: how many colors the project starts with
export type PaletteChoice = 4 | 16 | 256;

// Starting colors for the 4- and 16-color palettes.
// They go in slots 1–4 or 1–16; slot 0 is always transparent.
const starterColors4 =
[
  '#222211',
  '#556644',
  '#AABB77',
  '#FFFFFF',
];

const starterColors16 =
[
  '#000000',
  '#333355',
  '#444477',
  '#336699',
  '#5588BB',
  '#66AACC',
  '#FFFFFF',
  '#FFCC77',
  '#EE7755',
  '#BB3355',
  '#885544',
  '#553355',
  '#338877',
  '#33BB66',
  '#AAFF77',
  '#888899',
];

function buildStarterPalette(colorCount: PaletteChoice): string[]
{
  // A copy, so editing a project's palette never changes the default palette itself
  if (colorCount === 256)
  {
    return defaultPalette.slice();
  }

  let starterColors = starterColors16;

  if (colorCount === 4)
  {
    starterColors = starterColors4;
  }

  // Slot 0: transparent (its color is never drawn)
  const palette: string[] = ['#000000'];

  for (const color of starterColors)
  {
    palette.push(color);
  }

  // The remaining slots start black
  while (palette.length < 256)
  {
    palette.push('#000000');
  }

  return palette;
}

// A new project: one frame with one empty (transparent) layer
export function createNewProject(width: number, height: number, colorCount: PaletteChoice, frameCount: number, layerCount: number, fps: number): Project
{
  const frameList = [];
  for (let frameNum = 0; frameNum < frameCount; frameNum++)
  {
    const layerList = [];
    for (let layerNum = 0; layerNum < layerCount; layerNum++)
    {
      const layer = 
      {
        id: 'l' + (layerNum+1),
        name: 'Layer ' + (layerNum+1),
        visible: true,
        opacity: 1,
        pixels: new Uint8Array(width * height), // all 0: transparent
      };
      layerList.push(layer);
    }

    const frame = 
    {
      id: 'f' + (frameNum+1),
      durationMS: 1000/fps,
      layers: layerList,
    };
    frameList.push(frame);
  }

  const project: Project =
  {
    width: width,
    height: height,
    transparentIndex: 0,
    palette: buildStarterPalette(colorCount),
    frames: frameList
  };

  return project;
}
