<script setup lang="ts">
import { ref, triggerRef, watch } from 'vue';
import
{
  project,
  primaryColorIndex,
  secondaryColorIndex,
  paletteRangeFirst,
  paletteRangeLast,
} from '../editorState';
import { rgbToHsl, hslToRgb, rgbToHsv, hsvToRgb } from '../color';
import { buildMoveMapping, applyPaletteMapping } from '../paletteMapping';
import { recordPaletteChange, recordPaletteMove } from '../history';

// ---------- Drag-and-drop to move colours ----------

// The block being dragged (one slot, or the whole range), and which of its slots was grabbed
let isDragging = false;
let dragFirstIndex = 0;
let dragLastIndex = 0;
let grabOffset = 0;        // how many slots into the block the grabbed swatch is

// Where the dragged block would start if dropped now (-1 when it can't be dropped), for the highlight
const dropFirstIndex = ref(-1);

// Ticked: pixels follow their colour to its new slot, so the image looks the same.
// Unticked: pixels keep their index and show whatever colour now sits there.
const remapOnMove = ref(true);

function handleSwatchDragStart(index: number, event: DragEvent): void
{
  // Grabbing a swatch inside the range drags the whole range; anywhere else, just that colour
  if (isInRange(index))
  {
    dragFirstIndex = paletteRangeFirst.value;
    dragLastIndex = paletteRangeLast.value;
  }
  else
  {
    dragFirstIndex = index;
    dragLastIndex = index;
  }

  grabOffset = index - dragFirstIndex;
  isDragging = true;

  if (event.dataTransfer !== null)
  {
    event.dataTransfer.effectAllowed = 'move';

    // Firefox only starts a drag if some data is attached, even though we don't read it
    event.dataTransfer.setData('text/plain', String(index));
  }
}

// Where the block would start if the grabbed swatch were dropped on this slot
function getDropFirstIndex(index: number): number
{
  const blockLength = dragLastIndex - dragFirstIndex + 1;
  let newFirstIndex = index - grabOffset;

  // Keep the whole block inside the palette
  if (newFirstIndex < 0)
  {
    newFirstIndex = 0;
  }
  if (newFirstIndex > 256 - blockLength)
  {
    newFirstIndex = 256 - blockLength;
  }

  return newFirstIndex;
}

function handleSwatchDragOver(index: number, event: DragEvent): void
{
  // Something else is being dragged in (a file, for example)
  if (isDragging === false)
  {
    return;
  }

  const newFirstIndex = getDropFirstIndex(index);
  const mapping = buildMoveMapping(dragFirstIndex, dragLastIndex, newFirstIndex, project.value.transparentIndex);

  // Not a possible drop (it would move the transparent slot, or change nothing)
  if (mapping === null)
  {
    dropFirstIndex.value = -1;
    return;
  }

  // Dropping is refused by default. Cancelling dragover means "dropping here is allowed".
  event.preventDefault();

  dropFirstIndex.value = newFirstIndex;
}

function handleSwatchDrop(index: number, event: DragEvent): void
{
  // Stop the browser from doing its own thing with the dropped text (Firefox may search for it)
  event.preventDefault();

  if (isDragging === false)
  {
    return;
  }

  const newFirstIndex = getDropFirstIndex(index);
  const mapping = buildMoveMapping(dragFirstIndex, dragLastIndex, newFirstIndex, project.value.transparentIndex);

  if (mapping !== null)
  {
    applyPaletteMapping(mapping, remapOnMove.value);
    recordPaletteMove(mapping, remapOnMove.value);
  }
}

// Runs on the dragged swatch when the drag ends: after a drop, or when cancelled with Esc
function handleSwatchDragEnd(): void
{
  isDragging = false;
  dropFirstIndex.value = -1;
}

// True for every slot the dragged block would land on
function isInDropTarget(index: number): boolean
{
  if (dropFirstIndex.value === -1)
  {
    return false;
  }

  const blockLength = dragLastIndex - dragFirstIndex + 1;

  return index >= dropFirstIndex.value && index < dropFirstIndex.value + blockLength;
}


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

// Plain click: select one colour. Shift-click: select from the primary colour to here.
function handleSwatchClick(index: number, event: MouseEvent): void
{
  if (event.shiftKey)
  {
    extendRange(index);
    return;
  }

  primaryColorIndex.value = index;
  paletteRangeFirst.value = index;
  paletteRangeLast.value = index;
}

function extendRange(index: number): void
{
  // The primary colour is the anchor: the range runs from it to the clicked slot, either way
  const anchor = primaryColorIndex.value;
  const first = Math.min(anchor, index);
  const last = Math.max(anchor, index);

  // The transparent slot can't be part of a range
  const transparentIndex = project.value.transparentIndex;

  if (transparentIndex >= first && transparentIndex <= last)
  {
    return;
  }

  paletteRangeFirst.value = first;
  paletteRangeLast.value = last;
}

// True for every slot in the range, but only when more than one colour is selected
function isInRange(index: number): boolean
{
  if (paletteRangeFirst.value === paletteRangeLast.value)
  {
    return false;
  }

  return index >= paletteRangeFirst.value && index <= paletteRangeLast.value;
}

// The eyedropper (and anything else later) can change the primary colour without a click.
// If it lands outside the range, the range collapses to the new primary colour.
function handlePrimaryIndexChange(index: number): void
{
  if (index < paletteRangeFirst.value || index > paletteRangeLast.value)
  {
    paletteRangeFirst.value = index;
    paletteRangeLast.value = index;
  }
}

watch(primaryColorIndex, handlePrimaryIndexChange);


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

// Sets one RGB channel of the primary colour. Used by both the sliders and the arrow buttons.
function applyRgbChannel(channel: number, value: number): void
{
  const index = primaryColorIndex.value;

  if (isTransparent(index))
  {
    return;
  }

  // First change of this drag or click: remember where we started, for undo
  if (colorBeforeSliderDrag === null)
  {
    colorBeforeSliderDrag = project.value.palette[index];
  }

  const channels =
  [
    getPrimaryChannel(0),
    getPrimaryChannel(1),
    getPrimaryChannel(2),
  ];

  // Replace only the channel being changed
  channels[channel] = value;

  project.value.palette[index] = '#' + toHexPair(channels[0]) + toHexPair(channels[1]) + toHexPair(channels[2]);
  triggerRef(project);
}

// Runs continuously while an RGB slider is being dragged
function handleSliderInput(channel: number, event: Event): void
{
  const slider = event.target as HTMLInputElement;
  applyRgbChannel(channel, Number(slider.value));
}

// The arrow buttons: step is -1 or +1. Undo is recorded by stopStepping/handleStepClick
function stepRgbChannel(channel: number, step: number): void
{
  let value = getPrimaryChannel(channel) + step;

  // Stay within 0–255
  if (value < 0)
  {
    value = 0;
  }
  if (value > 255)
  {
    value = 255;
  }

  applyRgbChannel(channel, value);
}

// Sets one Hsx channel: Hue, saturation and lightness/value. Used by both the sliders and the arrow buttons.
function applyHsxChannel(channel: number, value: number): void
{
  const index = primaryColorIndex.value;

  if (isTransparent(index))
  {
    return;
  }

  if (colorBeforeSliderDrag === null)
  {
    colorBeforeSliderDrag = project.value.palette[index];
  }

  // Store the new value for this channel; the colour is then rebuilt from all three
  hsxValues.value[channel] = value;

  const hue = hsxValues.value[0];
  const saturation = hsxValues.value[1];
  const lightnessOrValue = hsxValues.value[2];

  let rgb: number[];

  if (sliderMode.value === 'hsv')
  {
    rgb = hsvToRgb(hue, saturation, lightnessOrValue);
  }
  else
  {
    rgb = hslToRgb(hue, saturation, lightnessOrValue);
  }

  const newColor = '#' + toHexPair(rgb[0]) + toHexPair(rgb[1]) + toHexPair(rgb[2]);

  // Remember this before triggerRef, so the watch recognises it as our own edit
  colorWrittenByHsxSliders = newColor;

  project.value.palette[index] = newColor;
  triggerRef(project);
}

// Runs continuously while an HSL or HSV slider is being dragged
function handleHsxInput(channel: number, event: Event): void
{
  const slider = event.target as HTMLInputElement;
  applyHsxChannel(channel, Number(slider.value));
}

// The arrow buttons: step is -1 or +1. Undo is recorded by stopStepping/handleStepClick
function stepHsxChannel(channel: number, step: number): void
{
  const maximum = hsxMaximums[channel];
  let value = hsxValues.value[channel] + step;

  if (channel === 0)
  {
    // Hue is a circle: past 359 comes 0, and below 0 comes 359
    if (value > maximum)
    {
      value = 0;
    }
    if (value < 0)
    {
      value = maximum;
    }
  }
  else
  {
    // Saturation and lightness/value stop at their ends
    if (value < 0)
    {
      value = 0;
    }
    if (value > maximum)
    {
      value = maximum;
    }
  }

  applyHsxChannel(channel, value);
}


// ---------- Arrow buttons: press, or hold to repeat ----------

let isStepping = false;
let repeatDelayTimer = 0;     // the pause before repeating starts
let repeatTimer = 0;          // the repeating itself

// What's being repeated: which set of sliders, which channel, and which way
let repeatIsHsx = false;
let repeatChannel = 0;
let repeatStep = 0;

function doRepeatStep(): void
{
  if (repeatIsHsx)
  {
    stepHsxChannel(repeatChannel, repeatStep);
  }
  else
  {
    stepRgbChannel(repeatChannel, repeatStep);
  }
}

function startRepeating(): void
{
  repeatTimer = window.setInterval(doRepeatStep, 50);
}

// Mouse or pen pressed on an arrow button
function startStepping(isHsx: boolean, channel: number, step: number, event: PointerEvent): void
{
  // Left button only
  if (event.button !== 0)
  {
    return;
  }

  isStepping = true;
  repeatIsHsx = isHsx;
  repeatChannel = channel;
  repeatStep = step;

  // One step straight away, then start repeating if the button is still held after a pause
  doRepeatStep();
  repeatDelayTimer = window.setTimeout(startRepeating, 400);
}

// Released, moved off the button, or interrupted
function stopStepping(): void
{
  if (isStepping === false)
  {
    return;
  }

  isStepping = false;
  window.clearTimeout(repeatDelayTimer);
  window.clearInterval(repeatTimer);

  // The whole hold is one undo step
  handleSliderChange();
}

// Enter or Space on a focused arrow button.
// Mouse presses are handled by startStepping, so only act when the click came from the
// keyboard: then event.detail is 0 (for mouse clicks it counts the clicks: 1, 2, ...).
function handleStepClick(isHsx: boolean, channel: number, step: number, event: MouseEvent): void
{
  if (event.detail !== 0)
  {
    return;
  }

  repeatIsHsx = isHsx;
  repeatChannel = channel;
  repeatStep = step;

  doRepeatStep();
  handleSliderChange();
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

// ---------- Slider mode: RGB, HSL or HSV ----------

type SliderMode = 'rgb' | 'hsl' | 'hsv';

const sliderModes: SliderMode[] =
[
  'rgb',
  'hsl',
  'hsv',
];

const sliderMode = ref<SliderMode>('rgb');

function setSliderMode(mode: SliderMode): void
{
  sliderMode.value = mode;
}


// ---------- HSL / HSV sliders ----------
// Both use the same three sliders: hue, saturation, and lightness (HSL) or value (HSV).

const hslNames = ['H', 'S', 'L'];
const hsvNames = ['H', 'S', 'V'];
const hsxMaximums = [359, 100, 100];
const hsxColors = ['#CC9933', '#9966CC', '#AAAAAA'];

// The sliders' own values, kept separately so rounding never makes them drift
const hsxValues = ref([0, 0, 0]);

// The last colour these sliders wrote to the palette ('' when none)
let colorWrittenByHsxSliders = '';

function getHsxNames(): string[]
{
  if (sliderMode.value === 'hsv')
  {
    return hsvNames;
  }

  return hslNames;
}

function getPrimaryColor(): string
{
  return project.value.palette[primaryColorIndex.value];
}

// Reads hue, saturation and lightness/value from the primary colour, for the current mode
function readHsxValuesFromPalette(): void
{
  colorWrittenByHsxSliders = '';

  const red = getPrimaryChannel(0);
  const green = getPrimaryChannel(1);
  const blue = getPrimaryChannel(2);

  if (sliderMode.value === 'hsv')
  {
    const hsv = rgbToHsv(red, green, blue);

    hsxValues.value =
    [
      hsv.hue,
      hsv.saturation,
      hsv.value,
    ];
  }
  else
  {
    const hsl = rgbToHsl(red, green, blue);

    hsxValues.value =
    [
      hsl.hue,
      hsl.saturation,
      hsl.lightness,
    ];
  }
}

// Runs whenever the primary colour changes, whatever changed it
function handlePrimaryColorChange(color: string): void
{
  // Our own edit: keep the slider values exactly as they are
  if (color === colorWrittenByHsxSliders)
  {
    return;
  }

  readHsxValuesFromPalette();
}

// Saturation means different things in HSL and HSV, so switching re-reads the colour.
// Hue means the same in both, so the current one is kept. That way greys keep their hue.
function handleSliderModeChange(): void
{
  const hue = hsxValues.value[0];
  readHsxValuesFromPalette();
  hsxValues.value[0] = hue;
}

// immediate: true also runs it once at the start, so the sliders begin in the right place
watch(getPrimaryColor, handlePrimaryColorChange, { immediate: true });
watch(sliderMode, handleSliderModeChange);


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
          transparent: isTransparent(index),
          'in-range': isInRange(index),
          'drop-target': isInDropTarget(index)
        }"
        :style="{ backgroundColor: color }"
        :aria-label="'Colour ' + index + ': ' + color"
        :aria-pressed="isPrimary(index)"
        :draggable="isTransparent(index) === false"
        @click="handleSwatchClick(index, $event)"
        @contextmenu.prevent="selectSecondaryColor(index)"
        @dragstart="handleSwatchDragStart(index, $event)"
        @dragover="handleSwatchDragOver(index, $event)"
        @drop="handleSwatchDrop(index, $event)"
        @dragend="handleSwatchDragEnd"
      ></button>
    </div>
    <label class="remap-option">
      <input type="checkbox" v-model="remapOnMove" />
      Remap on color move
    </label>
    <div class="sliders">
      <div class="slider-mode" role="group" aria-label="Slider type">
        <button
          v-for="mode in sliderModes"
          :key="mode"
          type="button"
          :class="{ active: sliderMode === mode }"
          :aria-pressed="sliderMode === mode"
          @click="setSliderMode(mode)"
        >{{ mode.toUpperCase() }}</button>
      </div>

      <template v-if="sliderMode === 'rgb'">
        <div
          v-for="(name, channel) in channelNames"
          :key="name"
          class="slider-row"
        >
          <span>{{ name }}</span>
          <button
            type="button"
            class="slider-step"
            :aria-label="'Decrease ' + name"
            :disabled="isTransparent(primaryColorIndex)"
            @pointerdown="startStepping(false, channel, -1, $event)"
            @pointerup="stopStepping"
            @pointerleave="stopStepping"
            @pointercancel="stopStepping"
            @click="handleStepClick(false, channel, -1, $event)"
          >&lt;</button>
          <input
            type="range"
            :aria-label="name"
            :style="{ '--thumb-color': channelColors[channel] }"
            min="0"
            max="255"
            step="1"
            :value="getPrimaryChannel(channel)"
            :disabled="isTransparent(primaryColorIndex)"
            @input="handleSliderInput(channel, $event)"
            @change="handleSliderChange"
          />
          <button
            type="button"
            class="slider-step"
            :aria-label="'Increase ' + name"
            :disabled="isTransparent(primaryColorIndex)"
            @pointerdown="startStepping(false, channel, 1, $event)"
            @pointerup="stopStepping"
            @pointerleave="stopStepping"
            @pointercancel="stopStepping"
            @click="handleStepClick(false, channel, 1, $event)"
          >&gt;</button>
          <span class="slider-value">{{ getPrimaryChannel(channel) }}</span>
        </div>
      </template>

      <template v-else>
        <div
          v-for="(name, channel) in getHsxNames()"
          :key="name"
          class="slider-row"
        >
          <span>{{ name }}</span>
          <button
            type="button"
            class="slider-step"
            :aria-label="'Decrease ' + name"
            :disabled="isTransparent(primaryColorIndex)"
            @pointerdown="startStepping(true, channel, -1, $event)"
            @pointerup="stopStepping"
            @pointerleave="stopStepping"
            @pointercancel="stopStepping"
            @click="handleStepClick(true, channel, -1, $event)"
          >&lt;</button>
          <input
            type="range"
            :aria-label="name"
            :style="{ '--thumb-color': hsxColors[channel] }"
            min="0"
            :max="hsxMaximums[channel]"
            step="1"
            :value="hsxValues[channel]"
            :disabled="isTransparent(primaryColorIndex)"
            @input="handleHsxInput(channel, $event)"
            @change="handleSliderChange"
          />
          <button
            type="button"
            class="slider-step"
            :aria-label="'Increase ' + name"
            :disabled="isTransparent(primaryColorIndex)"
            @pointerdown="startStepping(true, channel, 1, $event)"
            @pointerup="stopStepping"
            @pointerleave="stopStepping"
            @pointercancel="stopStepping"
            @click="handleStepClick(true, channel, 1, $event)"
          >&gt;</button>
          <span class="slider-value">{{ hsxValues[channel] }}</span>
        </div>
      </template>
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

/* Slots in the selected range: a white bar along the bottom edge.
   Side by side, the bars join into one line under the whole range. */
.swatch.in-range
{
  box-sizing: border-box;      /* keeps the swatch at its size, with the bar inside it */
  border-bottom: 2px solid #ffffff;
  border-top: 2px solid #ffffff;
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
  grid-template-columns: repeat(16, 14px); /* 8 columns, 16px each */
  gap: 0;
}

.swatch
{
  width: 14px;
  height: 14px;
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

/* RGB / HSL / HSV toggle: square buttons side by side */
.slider-mode
{
  display: flex;
  gap: 2px;
  margin-bottom: 4px;
}

.slider-mode button
{
  padding: 0 6px;
  font-family: monospace;
  line-height: 14px;
  color: #aaaaaa;
  background: #2a2a33;
  border: 2px solid #000000;
  border-radius: 0;
  cursor: pointer;
}

.slider-mode button.active
{
  color: #ffffff;
  background: #444477;
}

/* The slot the dragged colour will land in */
.swatch.drop-target
{
  position: relative;          /* needed for z-index to work */
  z-index: 1;                  /* draw the outline above the neighbouring swatches */
  outline: 2px solid #ffffff;
}

.remap-option
{
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-family: monospace;
  font-size: 12px;
}

/* Square, pixel-style checkbox */
.remap-option input[type="checkbox"]
{
  appearance: none;          /* turn off the browser's rounded box */
  width: 16px;
  height: 16px;
  margin: 0;
  background: #444455;
  border: 2px solid #000000;
  border-radius: 0;
  cursor: pointer;
}

/* Ticked: a solid square inside the box instead of a tick mark */
.remap-option input[type="checkbox"]:checked
{
  background: #ff5577;
  box-shadow: inset 0 0 0 1px #dd4433;
}

/* Keyboard focus: square outline, like the sliders */
.remap-option input[type="checkbox"]:focus-visible
{
  outline: 2px solid #ffffff;
  outline-offset: 1px;
}

</style>