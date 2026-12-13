import { triggerRef } from 'vue';
import { project, primaryColorIndex, secondaryColorIndex } from './editorState';

// A mapping describes a palette rearrangement as one array:
// mapping[oldIndex] is the slot that colour moves to.
// Every slot appears exactly once, so nothing is lost or duplicated.


// The mapping for dragging the colour in slot fromIndex to slot toIndex.
// The colours in between slide over by one to make room (insert, not swap).
//
// Example, moving slot 2 to slot 5:
//   before: a b C d e f g
//   after:  a b d e f C g
//
// Returns null if nothing would change, or if the move would shift the transparent slot.
export function buildInsertMapping(fromIndex: number, toIndex: number, transparentIndex: number): number[] | null
{
  if (fromIndex === toIndex)
  {
    return null;
  }

  // Every slot from the lowest to the highest of the two takes part in the move
  const lowest = Math.min(fromIndex, toIndex);
  const highest = Math.max(fromIndex, toIndex);

  if (transparentIndex >= lowest && transparentIndex <= highest)
  {
    return null;
  }

  // Start with every slot staying where it is
  const mapping: number[] = [];

  for (let index = 0; index < 256; index++)
  {
    mapping.push(index);
  }

  if (fromIndex < toIndex)
  {
    // Moving right: the slots after fromIndex, up to and including toIndex, each move one step left
    for (let index = fromIndex + 1; index <= toIndex; index++)
    {
      mapping[index] = index - 1;
    }
  }
  else
  {
    // Moving left: the slots from toIndex up to just before fromIndex each move one step right
    for (let index = toIndex; index < fromIndex; index++)
    {
      mapping[index] = index + 1;
    }
  }

  mapping[fromIndex] = toIndex;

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

  // TODO: remap ramps here too, once they exist

  // Redraws the canvas and the palette panel (CanvasViewport watches project)
  triggerRef(project);
}