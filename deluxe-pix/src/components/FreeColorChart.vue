<script setup lang="ts">
import { computed } from 'vue';
import { project, primaryColorIndex, secondaryColorIndex, version } from '../editorState';
import type { ColorButton } from '../editorState';
import { freeColorChart } from '../freeColorChart';
import { countSlotUsage } from '../paletteSlots';
import { pickColor, pickTransparent } from '../colorEditing';

// True when this chart cell shows the same colour as the primary colour
function isChartCellPrimary(chartIndex: number, color: string): boolean
{
  // Case 1: the primary is transparent, so only the transparent cell (position 0) lights up
  if (primaryColorIndex.value === 0)
  {
    return chartIndex === 0;
  }

  // Case 2: the primary is a real colour, so the transparent cell never lights up,
  // even though its stored colour is also '#000000'
  if (chartIndex === 0)
  {
    return false;
  }

  // Case 3: any other cell lights up when its colour is the primary's colour
  return color === project.value.palette[primaryColorIndex.value];
}

// The same check for the secondary colour
function isChartCellSecondary(chartIndex: number, color: string): boolean
{
  if (secondaryColorIndex.value === 0)
  {
    return chartIndex === 0;
  }

  if (chartIndex === 0)
  {
    return false;
  }

  return color === project.value.palette[secondaryColorIndex.value];
}

// A click on the chart. Position 0 stands for transparency, like palette slot 0 in Indexed mode.
function handleChartPick(chartIndex: number, color: string, button: ColorButton): void
{
  if (chartIndex === 0)
  {
    pickTransparent(button);
  }
  else
  {
    pickColor(color, button);
  }
}

const colorsUsedText = computed(calculateColorsUsedText);

function calculateColorsUsedText(): string
{
  // Read version, so this recalculates after every pixel change (painting doesn't trigger project)
  version.value;    // looks weird but the purpose is to trigger an update by reading it

  const counts = countSlotUsage(project.value);
  let usedCount = 0;

  for (let slot = 1; slot < 256; slot++)
  {
    if (counts[slot] !== 0)
    {
      usedCount++;
    }
  }

  return 'Colors: ' + usedCount + ' / 256';
}
</script>

<template>
  <div class="free-color-chart">
    <div class="palette-grid">
      <button
        v-for="(color, chartIndex) in freeColorChart"
        :key="chartIndex"
        type="button"
        class="swatch"
        :class="{
          transparent: chartIndex === 0,
          selected: isChartCellPrimary(chartIndex, color),
          secondary: isChartCellSecondary(chartIndex, color)
        }"
        :style="{ backgroundColor: color }"
        :aria-label="chartIndex === 0 ? 'Transparent' : 'Colour ' + color"
        @click="handleChartPick(chartIndex, color, 'primary')"
        @contextmenu.prevent="handleChartPick(chartIndex, color, 'secondary')"
      ></button>
    </div>
    <p class="colors-used">{{ colorsUsedText }}</p>
  </div>
</template>

<style scoped>
/* 16 columns of 14px swatches, no gaps */
.palette-grid
{
  display: grid;
  grid-template-columns: repeat(16, 14px);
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

/* Primary: two rings drawn inside the swatch, black on the outside, white inside it.
   One of them always shows up, whatever the colour underneath. */
.swatch.selected
{
  box-shadow: inset 0 0 0 1px #ffffff, inset 0 0 0 2px #000000;
}

/* Secondary: the same rings with the colours reversed */
.swatch.secondary
{
  box-shadow: inset 0 0 0 1px #000000, inset 0 0 0 2px #ffffff;
}

/* Checkerboard for the transparent cell */
.transparent
{
  background-image: repeating-conic-gradient(#cccccc 0 25%, #ffffff 0 50%);
  background-size: 8px 8px;
}
</style>