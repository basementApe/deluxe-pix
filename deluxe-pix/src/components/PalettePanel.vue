<script setup lang="ts">
import { project, primaryColorIndex, secondaryColorIndex } from '../editorState';
import { triggerRef } from 'vue';
import { recordPaletteChange } from '../history';


// The three or six digits of the primary colour, without "#".
// Empty for the transparent slot, so the placeholder shows instead.
function getPrimaryHexDigits()
{
  if (isTransparent(primaryColorIndex.value))
  {
    return '';
  }

  const color = project.value.palette[primaryColorIndex.value]; // for example "#B8CC66"
  return color.slice(1);                                         // "B8CC66"
}

// True for text like "B8CC66": exactly six hex digits
function isValidHexDigits(text: string)
{
  if (text.length !== 6 && text.length !== 3) // 3-digit hex codes like f0a are allowed. they get turned into ff00aa etc
  {
    return false;
  }

  const hexDigits = '0123456789ABCDEF';

  for (let position = 0; position < text.length; position++)
  {
    if (hexDigits.includes(text[position]) === false)
    {
      return false;
    }
  }

  return true;
}

function expandHexColor(text: string)
{
  if (text.length !== 3)
    return text;

    let expandedHex = '';

  for (let position = 0; position < text.length; position++)
  {
    expandedHex += text[position];
    expandedHex += text[position];
  }
  return expandedHex;
}


// Runs when the user presses Enter in the field, or clicks/tabs away from it
function applyHexInput(event: Event)
{
  const input = event.target as HTMLInputElement;
  const index = primaryColorIndex.value;
  const colorBefore = project.value.palette[index]; // "#B8CC66"
  const digitsBefore = colorBefore.slice(1);        // "B8CC66"

  const text = input.value.trim().toUpperCase();

  // Invalid input, or the transparent slot: put the old digits back
  if (isValidHexDigits(text) === false || isTransparent(index))
  {
    input.value = digitsBefore;
    return;
  }

  const colorAfter = '#' + expandHexColor(text);    // expandHexColor() returns a six digit version of 3 digit color codes, or just the original text if already 6 digits

  // Unchanged, so no undo step is needed
  if (colorAfter === colorBefore)
  {
    input.value = colorAfter.slice(1);
    return;
  }

  project.value.palette[index] = colorAfter;
  triggerRef(project);
  recordPaletteChange(index, colorBefore, colorAfter);
  input.value = colorAfter.slice(1);
}

// Runs when the user pastes into the field.
// Accepts colours copied with a "#" (like "#B8CC66") and applies them right away.
function handleHexPaste(event: ClipboardEvent)
{
  if (event.clipboardData === null)
  {
    return;
  }

  // The text that's about to be pasted
  let text = event.clipboardData.getData('text').trim();

  if (text.startsWith('#'))
  {
    text = text.slice(1);
  }

  text = text.toUpperCase();

  // Not a colour: let the browser paste normally
  if (isValidHexDigits(text) === false)
  {
    return;
  }

  // Stop the browser's own paste; we fill the field ourselves
  event.preventDefault();

  const input = event.target as HTMLInputElement;
  input.value = text;
  applyHexInput(event);
}

function selectPrimaryColor(index: number)
{
  primaryColorIndex.value = index;
}

function isPrimary(index: number)
{
  return primaryColorIndex.value === index;
}

function selectSecondaryColor(index: number)
{
  secondaryColorIndex.value = index;
}

function isSecondary(index: number)
{
  return secondaryColorIndex.value === index;
}

function isTransparent(index: number)
{
  return index === project.value.transparentIndex;
}


// ---------- RGB sliders ----------

const channelNames = ['R', 'G', 'B'];
// Knob colour for each slider: red, green, blue
const channelColors = ['#CC3333', '#33AA44', '#3366DD'];

// The primary colour as it was when the current slider drag started.
// null when no drag is in progress.
let colorBeforeSliderDrag: string | null = null;

// One channel of the primary colour as a number from 0 to 255.
// channel: 0 = red, 1 = green, 2 = blue
function getPrimaryChannel(channel: number): number
{
  const color = project.value.palette[primaryColorIndex.value]; // "#B8CC66"
  const start = 1 + channel * 2;                                 // red at 1, green at 3, blue at 5
  return parseInt(color.slice(start, start + 2), 16);            // "B8" → 184
}

// Turns 0–255 into two hex digits: 5 → "05", 184 → "B8"
function toHexPair(value: number): string
{
  return value.toString(16).padStart(2, '0').toUpperCase();
}

// Runs continuously while a slider is being dragged
function handleSliderInput(channel: number, event: Event): void
{
  const index = primaryColorIndex.value;

  if (isTransparent(index))
  {
    return;
  }

  // First movement of this drag: remember where we started, for undo
  if (colorBeforeSliderDrag === null)
  {
    colorBeforeSliderDrag = project.value.palette[index];
  }

  const slider = event.target as HTMLInputElement;

  const channels =
  [
    getPrimaryChannel(0),
    getPrimaryChannel(1),
    getPrimaryChannel(2),
  ];

  // Replace only the channel this slider controls
  channels[channel] = Number(slider.value);

  project.value.palette[index] = '#' + toHexPair(channels[0]) + toHexPair(channels[1]) + toHexPair(channels[2]);
  triggerRef(project);
}

// Runs once when the slider is released
function handleSliderChange(): void
{
  if (colorBeforeSliderDrag === null)
  {
    return;
  }

  const index = primaryColorIndex.value;
  const colorAfter = project.value.palette[index];

  // Dragging and returning to the same spot changes nothing, so skip the undo step
  if (colorAfter !== colorBeforeSliderDrag)
  {
    recordPaletteChange(index, colorBeforeSliderDrag, colorAfter);
  }

  colorBeforeSliderDrag = null;
}

</script>

<template>
  <aside class="palette-panel" aria-label="Palette">
    <div class="active-colors">
      <div
        class="active-swatch"
        :class="{ transparent: isTransparent(primaryColorIndex) }"
        :style="{ backgroundColor: project.palette[primaryColorIndex] }"
        title="Primary colour (left click)"
      ></div>
      <div
        class="active-swatch"
        :class="{ transparent: isTransparent(secondaryColorIndex) }"
        :style="{ backgroundColor: project.palette[secondaryColorIndex] }"
        title="Secondary colour (right click)"
      ></div>
    </div>

    <label class="hex-field">
      Hex
      <span>#</span>
      <input
        type="text"
        maxlength="6"
        spellcheck="false"
        placeholder="none"
        :value="getPrimaryHexDigits()"
        :disabled="isTransparent(primaryColorIndex)"
        @change="applyHexInput"
        @paste="handleHexPaste"
      />
    </label>

    <div class="palette-grid">
      <button
        v-for="(color, index) in project.palette"
        :key="index"
        type="button"
        class="swatch"
        :class="{
            selected: isPrimary(index), 
            secondary: isSecondary(index),
            transparent: isTransparent(index)
        }"
        :style="{ backgroundColor: color }"
        :aria-label="'Colour ' + index + ': ' + color"
        :aria-pressed="isPrimary(index)"
        @click="selectPrimaryColor(index)"
        @contextmenu.prevent="selectSecondaryColor(index)"
      ></button>
    </div>
    <div class="sliders">
      <label
        v-for="(name, channel) in channelNames"
        :key="name"
        class="slider-row"
      >
        <span>{{ name }}</span>
        <input
          type="range"
          :style="{ '--thumb-color': channelColors[channel] }"
          min="0"
          max="255"
          step="1"
          :value="getPrimaryChannel(channel)"
          :disabled="isTransparent(primaryColorIndex)"
          @input="handleSliderInput(channel, $event)"
          @change="handleSliderChange"
        />
        <span class="slider-value">{{ getPrimaryChannel(channel) }}</span>
      </label>
    </div>
  </aside>
</template>

<style scoped>
.palette-panel
{
  padding: 4px;
}

.active-swatch
{
  width: 90px;
  height: 48px;
  border: 2px solid #000000;
}

.hex-field
{
  display: block;
  margin: 4px 0 8px 0;
  font-family: monospace;
}
.hex-field input
{
  width: 7ch;
  font-family: monospace;
}

.palette-grid
{
  display: grid;
  grid-template-columns: repeat(16, 12px); /* 8 columns, 16px each */
  gap: 0;
}

.swatch
{
  width: 12px;
  height: 12px;
  padding: 0;
  border: none;
  cursor: pointer;
}

/* Two rings drawn inside the swatch: black on the outside, white inside it.
   One of them always shows up, whatever the colour underneath. */
.swatch.selected
{
  box-shadow: inset 0 0 0 1px #ffffff, inset 0 0 0 2px #000000;
}

/* Primary and secondary big swatches, side by side */
.active-colors
{
  display: flex;
  gap: 4px;
}

/* Secondary: a thinner ring with the colours reversed (white outside,
   black inside), so it looks different from the primary ring */
.swatch.secondary
{
  box-shadow: inset 0 0 0 1px #000000, inset 0 0 0 2px #ffffff;
}

/* Checkerboard for the transparent slot */
.transparent
{
  background-image: repeating-conic-gradient(#cccccc 0 25%, #ffffff 0 50%);
  background-size: 8px 8px;
}

/* RGB / HSL sliders */
/* Space between the palette grid and the sliders below it */
.sliders
{
  margin-top: 6px;
}

.slider-row
{
  display: flex;
  align-items: center;
  gap: 2px;
  font-family: monospace;
  font-size: 0.75rem;
  line-height: 14px;   /* same as the slider's height, so the text no longer makes the row taller */
  margin-bottom: 3px;
}

.slider-row input
{
  width: 156px;
}

/* Fixed width, so the slider doesn't jump when the number goes from 9 to 10 */
.slider-value
{
  width: 3ch;
  text-align: right;
}

/* ---------- Sliders: square, chunky, no rounded corners ---------- */

.slider-row input[type="range"]
{
  /* Turn off the browser's own look, so the rules below take over */
  appearance: none;
  width: 156px;
  height: 14px;            /* room for the knob */
  margin: 0;
  background: transparent;
  cursor: pointer;
}

/* Track: the bar the knob slides along (Chrome, Edge, Electron) */
.slider-row input[type="range"]::-webkit-slider-runnable-track
{
  height: 8px;
  background: #2a2a33;
  border: 2px solid #000000;
  border-radius: 0;
}

/* Knob (Chrome, Edge, Electron) */
.slider-row input[type="range"]::-webkit-slider-thumb
{
  appearance: none;
  box-sizing: border-box;  /* the 12px includes the border */
  width: 12px;
  height: 18px;
  margin-top: -3px;        /* centres the 12px knob on the 6px track: (6 - 12) / 2 */
  background: var(--thumb-color);
  border: 2px solid #000000;
  border-radius: 0;
}

/* Track (Firefox) */
.slider-row input[type="range"]::-moz-range-track
{
  height: 8px;
  background: #2a2a33;
  border: 2px solid #000000;
  border-radius: 0;
}

/* Knob (Firefox centres it by itself, so no margin needed) */
.slider-row input[type="range"]::-moz-range-thumb
{
  box-sizing: border-box;
  width: 12px;
  height: 18px;
  background: var(--thumb-color);
  border: 2px solid #000000;
  border-radius: 0;
}

/* Keyboard focus: a square 2px outline instead of the browser's rounded glow */
.slider-row input[type="range"]:focus-visible
{
  outline: 2px solid #ffffff;
  outline-offset: 1px;
}

/* The transparent slot can't be edited */
.slider-row input[type="range"]:disabled
{
  cursor: default;
  opacity: 0.4;
}
</style>