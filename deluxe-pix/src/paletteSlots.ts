import type { Project } from './model';

// How many pixels use each of the 256 palette slots, counted over every layer of every frame
export function countSlotUsage(project: Project): number[]
{
  const counts: number[] = [];

  for (let slot = 0; slot < 256; slot++)
  {
    counts.push(0);
  }

  for (const frame of project.frames)
  {
    for (const layer of frame.layers)
    {
      for (let pixelIndex = 0; pixelIndex < layer.pixels.length; pixelIndex++)
      {
        const slot = layer.pixels[pixelIndex];
        counts[slot] = counts[slot] + 1;
      }
    }
  }

  return counts;
}

// The slot to use for a colour picked in FreeColor mode, or -1 when every slot is in use.
// otherSelectedSlot is the primary or secondary colour that isn't being picked: it's never taken,
// or that colour would change as well.
export function findSlotForColor(project: Project, color: string, otherSelectedSlot: number): number
{
  // 1. A slot that already holds this colour is reused, so FreeColor never makes duplicates.
  //    toUpperCase, because "#c0a040" and "#C0A040" are the same colour.
  for (let slot = 1; slot < project.palette.length; slot++)
  {
    if (project.palette[slot].toUpperCase() === color.toUpperCase())
    {
      return slot;
    }
  }

  // 2. Otherwise, the first slot no pixel uses (slot 0 is transparency, so the search starts at 1)
  const counts = countSlotUsage(project);

  for (let slot = 1; slot < project.palette.length; slot++)
  {
    if (counts[slot] === 0 && slot !== otherSelectedSlot)
    {
      return slot;
    }
  }

  return -1;
}