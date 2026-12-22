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

// Everything below belongs to this palette, and is rebuilt when it changes
let preparedFor = '';
let allowedSlots: number[] = [];
let paletteLookup: Uint8Array = new Uint8Array(0);
let labPalette: LabColor[] = [];

// Answers already worked out: one for every share (0 to 100), lower slot and upper slot.
// 0 means "not worked out yet". It can't be a real answer, because slot 0 is transparency.
const blendCache = new Uint8Array(101 * 256 * 256);

// Call before blending. Does nothing if the palette and the allowed slots are the same as last time.
export function prepareBlending(palette: string[], slots: number[]): void
{
  // Everything the cached answers depend on, as one long text.
  // The comma keeps slots 1 and 12 ("1,12") different from slots 11 and 2 ("11,2").
  const description = palette.join('') + ' ' + slots.join(',') + ' ' + addNewColors.value;

  if (description === preparedFor)
  {
    return;
  }

  preparedFor = description;
  allowedSlots = slots;
  paletteLookup = buildPaletteLUT(palette);
  labPalette = buildLabPalette(palette);
  blendCache.fill(0);
}

// One channel (red, green or blue) of the mix. share is how much the upper colour counts, 0 to 100
function mixChannel(slotBelow: number, slotAbove: number, channel: number, share: number): number
{
  const below = paletteLookup[slotBelow * 4 + channel];
  const above = paletteLookup[slotAbove * 4 + channel];

  return below + (above - below) * share / 100;
}

// FreeColor: gives a mixed colour a palette slot. Returns the slot, or -1 when all are in use.
// color and labColor are the same colour, written in two ways: "#DD8066" and OKLab.
function addMixedColor(color: string, labColor: LabColor): number
{
  // The palette may change here, so make the next stroke start with an empty cache
  preparedFor = '';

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
  labPalette[freeSlot] = labColor;
  allowedSlots.push(freeSlot);

  return freeSlot;
}

// The palette slot closest to the mix of two slots
function blendSlots(slotBelow: number, slotAbove: number, share: number): number
{
  // Each combination has its own place in the table, like y * width + x for pixels
  const position = (share * 256 + slotBelow) * 256 + slotAbove;

  if (blendCache[position] !== 0)
  {
    return blendCache[position];
  }

  const red = mixChannel(slotBelow, slotAbove, 0, share);
  const green = mixChannel(slotBelow, slotAbove, 1, share);
  const blue = mixChannel(slotBelow, slotAbove, 2, share);

  const labColor = rgbToLab(red, green, blue);
  let slot = findNearestSlot(labColor, labPalette, allowedSlots);

  if (project.value.colorMode === 'free' && addNewColors.value)
  {
    const mixedColor = '#' + toHexPair(Math.round(red)) + toHexPair(Math.round(green)) + toHexPair(Math.round(blue));
    const mixedSlot = addMixedColor(mixedColor, labColor);
    if (mixedSlot !== -1)
      slot = mixedSlot;
  }
  
  blendCache[position] = slot;
  return slot;
}

// Puts one pixel on top of another
export function blendPixel(slotBelow: number, opacityBelow: number, slotAbove: number, opacityAbove: number): BlendedPixel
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

  return { slot: blendSlots(slotBelow, slotAbove, share), opacity: Math.round(opacity) };
}