
export interface Project
{
  width: number;
  height: number;
  palette: string[];            // up to 256 hex colours
  transparentIndex: number;
  frames: Frame[];
}

export interface Frame { id: string; delay: number; layers: Layer[]; }

export interface Layer
{
  id: string;
  name: string;
  visible: boolean;
  opacity: number;              // 0 = invisible, 1 = fully opaque
  pixels: Uint8Array;           // one palette index per pixel
  truecolor: Uint8ClampedArray | null; // RGBA per pixel, or null until a true-colour tool first writes to this layer
}