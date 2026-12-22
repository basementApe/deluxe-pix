<script setup lang="ts">
import { watch, ref } from 'vue';
import
{
  project,
  primaryColorIndex,
  secondaryColorIndex,
  paletteRangeFirst,
  paletteRangeLast,
  isTransparent,
} from '../editorState';
import FreeColorChart from './FreeColorChart.vue';
import PaletteGrid from './PaletteGrid.vue';
import ColorEditor from './ColorEditor.vue';
import LayersPanel from './LayersPanel.vue';

// True when the window is taller than it is wide (a square window counts as portrait too)
const startsInPortrait: boolean = window.matchMedia('(orientation: portrait)').matches;

const isMinimized = ref(startsInPortrait);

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

function minimizePanel():void
{
  isMinimized.value = true;
}

function restorePanel():void
{
  isMinimized.value = false;
}

watch(primaryColorIndex, handlePrimaryIndexChange);

</script>


<template>
  <aside
    class="palette-panel"
    :class="{ minimized: isMinimized }"
    aria-label="Palette"
  >
    <!-- Only visible while minimized: a thin handle that brings the panel back,
         with the selected colours underneath so they stay visible -->
    <div v-show="isMinimized" class="minimized-bar">
      <button
        class="panel-handle"
        title="Show palette"
        @click="restorePanel"
      >◀</button>

      <div
        class="mini-swatch"
        :class="{ transparent: isTransparent(primaryColorIndex) }"
        :style="{ backgroundColor: project.palette[primaryColorIndex] }"
        title="Primary color"
        @click="restorePanel"
      ></div>
      <div
        class="mini-swatch"
        :class="{ transparent: isTransparent(secondaryColorIndex) }"
        :style="{ backgroundColor: project.palette[secondaryColorIndex] }"
        title="Secondary color"
        @click="restorePanel"
      ></div>
    </div>

    <!-- v-show, not v-if: the children stay alive while hidden, so they keep their state -->
    <div v-show="isMinimized === false" class="panel-content">
      <div class="panel-header">
        <button
          class="minimize-button"
          title="Hide palette"
          @click="minimizePanel"
        >▶</button>
      </div>

      <div class="active-colors">
        <div
          class="active-swatch"
          :class="{ transparent: isTransparent(primaryColorIndex) }"
          :style="{ backgroundColor: project.palette[primaryColorIndex] }"
          title="Primary color (left click)"
        ></div>
        <div
          class="active-swatch"
          :class="{ transparent: isTransparent(secondaryColorIndex) }"
          :style="{ backgroundColor: project.palette[secondaryColorIndex] }"
          title="Secondary color (right click)"
        ></div>
      </div>

      <template v-if="project.colorMode === 'indexed'">
        <PaletteGrid />
      </template>

      <template v-else>
        <FreeColorChart />
      </template>

      <ColorEditor />
      <LayersPanel />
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

/* Minimized: no padding, so the panel is only as wide as the handle */
.palette-panel.minimized
{
  padding: 0;
}

/* Row above the swatches, minimize button pushed to the right */
.panel-header
{
  display: flex;
  justify-content: flex-end;
  margin-bottom: 4px;
}

/* Both buttons: square and flat, overriding Vite's rounded starter buttons in style.css */
.minimize-button,
.panel-handle
{
  border-radius: 0;
  padding: 0;
  border: 2px solid #000000;
  background-color: #ffffff;
  color: #000000;
  font-size: 10px;
  line-height: 1;
  cursor: pointer;
}

.minimize-button
{
  width: 20px;
  height: 20px;
}

/* Tall and thin, so it takes little room at the right edge */
.panel-handle
{
  width: 16px;
  height: 48px;
}

/* Minimized: the handle with the selected colours stacked under it */
.minimized-bar
{
  display: flex;
  flex-direction: column;   /* top to bottom instead of side by side */
  gap: 2px;
}

/* Same width as the handle, so the column stays one handle wide */
.mini-swatch
{
  width: 24px;
  height: 24px;
  box-sizing: border-box;   /* the border goes inside the 16px, not around it */
  /* box-shadow: inset 0 0 0 2px #000000, inset 0 0 0 4px #99aa88; */
}

</style>