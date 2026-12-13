import { triggerRef } from 'vue';
import
{
  project,
  primaryColorIndex,
  secondaryColorIndex,
  paletteRangeFirst,
  paletteRangeLast,
} from './editorState';

// A mapping describes a palette rearrangement as one array:
// mapping[oldIndex] is the slot that colour moves to.
// Every slot appears exactly once, so nothing is lost or duplicated.


// The mapping for moving the block of slots firstIndex..lastIndex (one slot when they're equal)
// so that it starts at newFirstIndex. The other colours close the gap and make room, keeping their order.
//
// Example, moving slots 2–3 so they start at slot 4:
//   before: a b C D e f g
//   after:  a b e f C D g
//
// Returns null if nothing would change, or if the transparent slot would move.
export function buildMoveMapping(firstIndex: number, lastIndex: number, newFirstIndex: number, transparentIndex: number): number[] | null
{
  if (newFirstIndex === firstIndex)
  {
    return null;
  }

  // 1. Every slot outside the block, in order
  const others: number[] = [];

  for (let index = 0; index < 256; index++)
  {
    if (index < firstIndex || index > lastIndex)
    {
      others.push(index);
    }
  }

  // 2. The new order: the others, with the block put back in at newFirstIndex.
  //    newOrder[newSlot] is the old slot whose colour ends up in newSlot.
  const newOrder: number[] = [];

  for (let position = 0; position < newFirstIndex; position++)
  {
    newOrder.push(others[position]);
  }

  for (let index = firstIndex; index <= lastIndex; index++)
  {
    newOrder.push(index);
  }

  for (let position = newFirstIndex; position < others.length; position++)
  {
    newOrder.push(others[position]);
  }

  // 3. Turn it round: mapping[oldSlot] = newSlot
  const mapping: number[] = [];

  for (let index = 0; index < 256; index++)
  {
    mapping.push(0);
  }

  for (let newSlot = 0; newSlot < newOrder.length; newSlot++)
  {
    mapping[newOrder[newSlot]] = newSlot;
  }

  // The transparent slot must stay where it is
  if (mapping[transparentIndex] !== transparentIndex)
  {
    return null;
  }

  return mapping;
}

// The mapping that undoes another one: if a colour went from 2 to 5, it goes from 5 back to 2
export function reverseMapping(mapping: number[]): number[]
{
  // Same length; every entry gets overwritten below
  const reversed = mapping.slice();

  for (let oldIndex = 0; oldIndex < mapping.length; oldIndex++)
  {
    const newIndex = mapping[oldIndex];
    reversed[newIndex] = oldIndex;
  }

  return reversed;
}

// Rearranges the palette by the mapping.
// remapPixels true:  pixels follow their colour, so the image looks the same.
// remapPixels false: pixels keep their index, so the image shows whatever colour now sits there.
export function applyPaletteMapping(mapping: number[], remapPixels: boolean): void
{
  // Move every colour to its new slot
  const oldPalette = project.value.palette;
  const newPalette = oldPalette.slice();
  
  for (let oldIndex = 0; oldIndex < oldPalette.length; oldIndex++)
  {
    newPalette[mapping[oldIndex]] = oldPalette[oldIndex];
  }

  project.value.palette = newPalette;

  // Every layer in every frame, not just the one on screen
  if (remapPixels)
  {
    for (const frame of project.value.frames)
    {
      for (const layer of frame.layers)
      {
        for (let pixel = 0; pixel < layer.pixels.length; pixel++)
        {
          // The same lookup-table idea as the palette LUT
          layer.pixels[pixel] = mapping[layer.pixels[pixel]];
        }
      }
    }
  }

  // The selected colours follow the colours you moved, in both modes
  primaryColorIndex.value = mapping[primaryColorIndex.value];
  secondaryColorIndex.value = mapping[secondaryColorIndex.value];

  // The selected range follows its colours, as long as they still sit side by side.
  // Find the lowest and highest new slot among the range's colours:
  // they're still side by side if those are exactly as far apart as before.
  let lowest = 256;
  let highest = -1;

  for (let index = paletteRangeFirst.value; index <= paletteRangeLast.value; index++)
  {
    const newIndex = mapping[index];

    if (newIndex < lowest)
    {
      lowest = newIndex;
    }
    if (newIndex > highest)
    {
      highest = newIndex;
    }
  }

  if (highest - lowest === paletteRangeLast.value - paletteRangeFirst.value)
  {
    paletteRangeFirst.value = lowest;
    paletteRangeLast.value = highest;
  }
  else
  {
    // Split up: fall back to the primary colour on its own (already moved above)
    paletteRangeFirst.value = primaryColorIndex.value;
    paletteRangeLast.value = primaryColorIndex.value;
  }
  
  // Redraws the canvas and the palette panel (CanvasViewport watches project)
  triggerRef(project);
}