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

// A slot other than skipSlot that holds this colour, or -1. Slot 0 is transparency and never counts.
// toUpperCase, because "#c0a040" and "#C0A040" are the same colour.
export function findSlotWithColor(project: Project, color: string, skipSlot: number): number
{
  for (let slot = 1; slot < project.palette.length; slot++)
  {
    if (slot !== skipSlot && project.palette[slot].toUpperCase() === color.toUpperCase())
    {
      return slot;
    }
  }

  return -1;
}

// The first slot no pixel uses, other than the two given (the selected colours), or -1 when there is none
export function findUnusedSlot(project: Project, skipSlot: number, alsoSkipSlot: number): number
{
  const counts = countSlotUsage(project);

  for (let slot = 1; slot < project.palette.length; slot++)
  {
    if (counts[slot] === 0 && slot !== skipSlot && slot !== alsoSkipSlot)
    {
      return slot;
    }
  }

  return -1;
}

// The slot to use for a colour picked in FreeColor mode, or -1 when every slot is in use.
// otherSelectedSlot is the primary or secondary colour that isn't being picked: it's never taken,
// or that colour would change as well.
export function findSlotForColor(project: Project, color: string, otherSelectedSlot: number): number
{
  // 1. A slot that already holds this colour is reused, so FreeColor never makes duplicates
  const existingSlot = findSlotWithColor(project, color, -1);

  if (existingSlot !== -1)
  {
    return existingSlot;
  }

  // 2. Otherwise, an unused slot
  return findUnusedSlot(project, otherSelectedSlot, -1);
}


// The slots blending may choose from. paintSlot is the color being painted with.
export function findBlendSlots(project: Project, paintSlot: number): number[]
{
  const slots: number[] = [];

  let counts = countSlotUsage(project);
  // Slot 0 is transparency, so it's never a blend result
  for (let slot = 1; slot < project.palette.length; slot++)
  {
    if (project.colorMode === 'free' && !counts[slot] && slot !== paintSlot)
      continue;

    slots.push(slot);
  }

  return slots;
}
