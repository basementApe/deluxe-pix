import type { ColorMode, Layer, Project } from './model';

// The palette choices in the New dialog: how many colors the project starts with
export type PaletteChoice = 4 | 16 | 256;

// Starting colors for the 4- and 16-color palettes.
// They go in slots 1–4 or 1–16; slot 0 is always transparent.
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

// Every new project starts with 256 slots: transparent, the 16 starter colours, then black
function buildStarterPalette(): string[]
{
  // Slot 0: transparent (its colour is never drawn)
  const palette: string[] = ['#000000'];

  for (const color of starterColors16)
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

// One empty (transparent) layer
export function createLayer(name: string, width: number, height: number): Layer
{
  const layer: Layer =
  {
    id: crypto.randomUUID(),   // always unique, also after deleting and adding layers
    name: name,
    visible: true,
    opacity: 100,
    pixels: new Uint8Array(width * height), // all 0: transparent
    opacities: new Uint8Array(width * height).fill(100),
  };

  return layer;
}

// A new project: one frame with one empty (transparent) layer
export function createNewProject(width: number, height: number, colorMode: ColorMode, frameCount: number, layerCount: number, fps: number): Project
{
  const frameList = [];
  for (let frameNum = 0; frameNum < frameCount; frameNum++)
  {
    const layerList = [];
    for (let layerNum = 0; layerNum < layerCount; layerNum++)
    {
      layerList.push(createLayer('Layer ' + (layerNum + 1), width, height));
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
    colorMode: colorMode,
    transparentIndex: 0,
    palette: buildStarterPalette(),
    frames: frameList
  };

  return project;
}
