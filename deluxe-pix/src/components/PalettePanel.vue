<script setup lang="ts">
import { watch } from 'vue';
import
{
  project,
  primaryColorIndex,
  secondaryColorIndex,
  paletteRangeFirst,
  paletteRangeLast,
} from '../editorState';
import FreeColorChart from './FreeColorChart.vue';
import PaletteGrid from './PaletteGrid.vue';
import ColorEditor from './ColorEditor.vue';
import { isTransparent } from '../editorState';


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

    <ColorEditor />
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

</style>