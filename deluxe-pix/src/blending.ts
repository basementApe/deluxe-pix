import { rgbToLab, toHexPair } from './color';
import { project, primaryColorIndex, secondaryColorIndex, addNewColors } from './editorState';
import { findSlotWithColor, findUnusedSlot } from './paletteSlots';
import type { LabColor } from './color';
import { buildPaletteLUT } from './render/palette';
import { buildLabPalette, findNearestSlot } from './paletteMatching';

// The result of putting one pixel on top of another
export interface BlendedPixel
{
  slot: number;
  opacity: number;   // 1 to 100
}

// Everything needed to blend, kept together so there can be more than one set.
export interface Blender
{
  canAddColors: boolean;      // may this one put new colours in the palette?
  preparedFor: string;        // what the cache was made for, as one long text
  allowedSlots: number[];     // the slots a mix may end up as
  paletteLookup: Uint8Array;  // the palette as red, green, blue, alpha numbers
  labPalette: LabColor[];     // the palette in OKLab

  // Answers already worked out: one for every share (0 to 100), lower slot and upper slot.
  // 0 means "not worked out yet". It can't be a real answer, because slot 0 is transparency.
  cache: Uint8Array;
}

function createBlender(canAddColors: boolean): Blender
{
  const blender: Blender =
  {
    canAddColors: canAddColors,
    preparedFor: '',
    allowedSlots: [],
    paletteLookup: new Uint8Array(0),
    labPalette: [],
    cache: new Uint8Array(101 * 256 * 256),
  };

  return blender;
}

// Used by the tools that paint: pencil and bucket
export const strokeBlender = createBlender(true);
// Used when drawing the screen. false: drawing must never change the palette
export const screenBlender = createBlender(false);


// Call before blending. Does nothing if the palette and the allowed slots are the same as last time.
export function prepareBlending(blender: Blender, palette: string[], slots: number[]): void
{
  // Everything the cached answers depend on, as one long text.
  // The comma keeps slots 1 and 12 ("1,12") different from slots 11 and 2 ("11,2").
  const description = palette.join('') + ' ' + slots.join(',') + ' ' + addNewColors.value;

  if (description === blender.preparedFor)
  {
    return;
  }

  blender.preparedFor = description;
  blender.allowedSlots = slots;
  blender.paletteLookup = buildPaletteLUT(palette);
  blender.labPalette = buildLabPalette(palette);
  blender.cache.fill(0);
}

// One channel (red, green or blue) of the mix. share is how much the upper colour counts, 0 to 100
function mixChannel(blender: Blender, slotBelow: number, slotAbove: number, channel: number, share: number): number
{
  const below = blender.paletteLookup[slotBelow * 4 + channel];
  const above = blender.paletteLookup[slotAbove * 4 + channel];

  return below + (above - below) * share / 100;
}

// FreeColor: gives a mixed colour a palette slot. Returns the slot, or -1 when all are in use.
// color and labColor are the same colour, written in two ways: "#DD8066" and OKLab.
function addMixedColor(blender: Blender, color: string, labColor: LabColor): number
{
  // The palette may change here, so make the next stroke start with an empty cache
  blender.preparedFor = '';

  // 1. Already in the palette? Use that slot
  const existingSlot = findSlotWithColor(project.value, color, -1);

  if (existingSlot !== -1)
  {
    return existingSlot;
  }

  // 2. Otherwise, a slot no pixel uses. Never the primary or secondary colour's slot
  const freeSlot = findUnusedSlot(project.value, primaryColorIndex.value, secondaryColorIndex.value);

  if (freeSlot === -1)
  {
    return -1;
  }

  // 3. Put the colour there, and let the rest of this stroke use it too
  project.value.palette[freeSlot] = color;
  blender.labPalette[freeSlot] = labColor;
  blender.allowedSlots.push(freeSlot);

  return freeSlot;
}

// The palette slot closest to the mix of two slots
function blendSlots(blender: Blender, slotBelow: number, slotAbove: number, share: number): number
{
  // Each combination has its own place in the table, like y * width + x for pixels
  const position = (share * 256 + slotBelow) * 256 + slotAbove;

  if (blender.cache[position] !== 0)
  {
    return blender.cache[position];
  }

  const red = mixChannel(blender, slotBelow, slotAbove, 0, share);
  const green = mixChannel(blender, slotBelow, slotAbove, 1, share);
  const blue = mixChannel(blender, slotBelow, slotAbove, 2, share);

  const labColor = rgbToLab(red, green, blue);
  let slot = findNearestSlot(labColor, blender.labPalette, blender.allowedSlots);

  // Only a blender that is allowed to may change the palette
  if (blender.canAddColors && project.value.colorMode === 'free' && addNewColors.value)
  {
    const mixedColor = '#' + toHexPair(Math.round(red)) + toHexPair(Math.round(green)) + toHexPair(Math.round(blue));
    const mixedSlot = addMixedColor(blender, mixedColor, labColor);

    if (mixedSlot !== -1)
    {
      slot = mixedSlot;
    }
  }

  blender.cache[position] = slot;
  return slot;
}

// Puts one pixel on top of another
export function blendPixel(blender: Blender, slotBelow: number, opacityBelow: number, slotAbove: number, opacityAbove: number): BlendedPixel
{
  // Nothing to mix: painting with transparency (which erases), on an empty pixel, or with a solid colour
  if (slotAbove === 0 || slotBelow === 0 || opacityAbove === 100)
  {
    return { slot: slotAbove, opacity: opacityAbove };
  }

  const opacity = opacityAbove + opacityBelow * (100 - opacityAbove) / 100;

  // The same colour twice: only the opacity changes
  if (slotAbove === slotBelow)
  {
    return { slot: slotAbove, opacity: Math.round(opacity) };
  }

  // How much of the visible colour comes from the upper pixel
  const share = Math.round(opacityAbove / opacity * 100);

  return { slot: blendSlots(blender, slotBelow, slotAbove, share), opacity: Math.round(opacity) };
}
