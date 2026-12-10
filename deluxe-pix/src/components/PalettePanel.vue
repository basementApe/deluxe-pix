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
  </aside>
</template>

<style scoped>
.palette-panel
{
  padding: 4px;
}

.active-swatch
{
  width: 64px;
  height: 64px;
  border: 1px solid #000000;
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
  grid-template-columns: repeat(8, 16px); /* 8 columns, 16px each */
  gap: 0;
}

.swatch
{
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  cursor: pointer;
}

/* Two rings drawn inside the swatch: black on the outside, white inside it.
   One of them always shows up, whatever the colour underneath. */
.swatch.selected
{
  box-shadow: inset 0 0 0 2px #000000, inset 0 0 0 3px #ffffff;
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
  box-shadow: inset 0 0 0 1px #ffffff, inset 0 0 0 2px #000000;
}

/* Checkerboard for the transparent slot */
.transparent
{
  background-image: repeating-conic-gradient(#cccccc 0 25%, #ffffff 0 50%);
  background-size: 8px 8px;
}

</style>