
export interface Project
{
  width: number;
  height: number;
  palette: string[];            // up to 256 hex colours
  transparentIndex: number | null;
  frames: Frame[];
}

export interface Frame { id: string; delay: number; layers: Layer[]; }

export interface Layer { id: string; name: string; visible: boolean; pixels: Uint8Array; }

