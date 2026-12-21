
// FreeColor: the palette is built behind the scenes, and the panel shows a color chart.
// Indexed: the palette's 256 slots are shown and edited directly.
export type ColorMode = 'free' | 'indexed';

export interface Project
{
  width: number;
  height: number;
  colorMode: ColorMode;
  palette: string[];            // always 256 hex colours
  transparentIndex: number;
  frames: Frame[];
}

export interface SavedProject
{
  id: string;            // unique, chosen the first time a project is saved
  name: string;          // shown in the recent list
  savedAt: number;       // Date.now(): milliseconds since 1970, for sorting the recent list
  formatVersion: number; // which version of the Project model this was saved with
  project: Project;
}

export interface Frame { id: string; durationMS: number; layers: Layer[]; }

export interface Layer
{
  id: string;
  name: string;
  visible: boolean;
  opacity: number;              // the whole layer: 1 to 100, 100 = solid
  pixels: Uint8Array;           // one palette index per pixel
  opacities: Uint8Array;        // one opacity per pixel: 1 to 100, 100 = solid. Ignored where the pixel is transparent
}
