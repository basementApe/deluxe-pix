<script setup lang="ts">
import { project, primaryColorIndex, secondaryColorIndex } from '../editorState';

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

// Text shown under the big swatch
function getPrimaryLabel()
{
  if (isTransparent(primaryColorIndex.value))
  {
    return 'Transparent';
  }

  return project.value.palette[primaryColorIndex.value];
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

    <p class="hex-readout">{{ getPrimaryLabel() }}</p>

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

.hex-readout
{
  margin: 4px 0 8px 0;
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