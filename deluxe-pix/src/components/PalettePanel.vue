<script setup lang="ts">
import { ref, watch } from 'vue';
import
{
  project,
  primaryColorIndex,
  secondaryColorIndex,
  paletteRangeFirst,
  paletteRangeLast,
} from '../editorState';
import { rgbToHsl, hslToRgb, rgbToHsv, hsvToRgb, toHexPair } from '../color';
import PixelSlider from './PixelSlider.vue';
import { beginColorEdit, cancelColorEdit, finishColorEdit, isColorEditInProgress, pickColor, setEditedColor } from '../colorEditing';
import FreeColorChart from './FreeColorChart.vue';
import PaletteGrid from './PaletteGrid.vue';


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

  const text = input.value.trim().toUpperCase();

  // Invalid input, or the transparent slot: put the old digits back
  if (isValidHexDigits(text) === false || (isTransparent(index) && project.value.colorMode === 'indexed'))
  {
    input.value = getPrimaryHexDigits();
    return;
  }

  const colorAfter = '#' + expandHexColor(text);    // expandHexColor() returns a six digit version of 3 digit color codes, or just the original text if already 6 digits

  // Unchanged, so no undo step is needed
  if (colorAfter === colorBefore && !isTransparent(index))
  {
    input.value = colorAfter.slice(1);
    return;
  }

  // FreeColor: choose the colour without touching the slot the primary uses now
  if (project.value.colorMode === 'free')
  {
    const picked = pickColor(colorAfter, 'primary');

    if (picked === false)
    {
      input.value = getPrimaryHexDigits();    // every slot in use: show the old colour again
    }

    return;
  }

  beginColorEdit();
  setEditedColor(colorAfter);
  finishColorEdit();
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


function isTransparent(index: number)
{
  return index === project.value.transparentIndex;
}


// ---------- RGB sliders ----------

const channelNames = ['R', 'G', 'B'];
// Knob colour for each slider: red, green, blue
const channelColors = ['#CC3333', '#33AA44', '#3366DD'];

// One channel of the primary colour as a number from 0 to 255.
// channel: 0 = red, 1 = green, 2 = blue
function getPrimaryChannel(channel: number): number
{
  const color = project.value.palette[primaryColorIndex.value]; // "#B8CC66"
  const start = 1 + channel * 2;                                 // red at 1, green at 3, blue at 5
  return parseInt(color.slice(start, start + 2), 16);            // "B8" → 184
}

// Sets one RGB channel of the primary colour. Used by both the sliders and the arrow buttons.
function applyRgbChannel(channel: number, value: number): void
{
  if (isTransparent(primaryColorIndex.value))
  {
    return;
  }

  // First change of this drag or click: set up the edit (in FreeColor, this may move the primary)
  if (isColorEditInProgress() === false)
  {
    if (beginColorEdit() === false)
    {
      return;
    }
  }

  const channels =
  [
    getPrimaryChannel(0),
    getPrimaryChannel(1),
    getPrimaryChannel(2),
  ];

  // Replace only the channel being changed
  channels[channel] = value;

  setEditedColor('#' + toHexPair(channels[0]) + toHexPair(channels[1]) + toHexPair(channels[2]));
}

// Sets one Hsx channel: Hue, saturation and lightness/value. Used by both the sliders and the arrow buttons.
function applyHsxChannel(channel: number, value: number): void
{
  if (isTransparent(primaryColorIndex.value))
  {
    return;
  }

  // First change of this drag or click: set up the edit (in FreeColor, this may move the primary)
  if (isColorEditInProgress() === false)
  {
    if (beginColorEdit() === false)
    {
      return;
    }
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

  colorWrittenByHsxSliders = newColor;

  setEditedColor(newColor);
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

    <template v-if="project.colorMode === 'indexed'">
      <PaletteGrid />
    </template>

    <template v-else>
      <FreeColorChart />
    </template>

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
          <PixelSlider
            :label="name"
            :value="getPrimaryChannel(channel)"
            :min="0"
            :max="255"
            :disabled="isTransparent(primaryColorIndex)"
            :thumb-color="channelColors[channel]"
            @input="applyRgbChannel(channel, $event)"
            @change="finishColorEdit"
            @cancel="cancelColorEdit"
          />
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
          <PixelSlider
            :label="name"
            :value="hsxValues[channel]"
            :wraps="channel === 0"
            :min="0"
            :max="hsxMaximums[channel]"
            :disabled="isTransparent(primaryColorIndex)"
            :thumb-color="hsxColors[channel]"
            @input="applyHsxChannel(channel, $event)"
            @change="finishColorEdit"
            @cancel="cancelColorEdit"
          />
          <span class="slider-value">{{ hsxValues[channel] }}</span>
        </div>
      </template>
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
        :disabled="project.colorMode === 'indexed' ? isTransparent(primaryColorIndex) : false"
        @change="applyHexInput"
        @paste="handleHexPaste"
      />
    </label>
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

/* Primary and secondary big swatches, side by side */
.active-colors
{
  display: flex;
  gap: 4px;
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

</style>