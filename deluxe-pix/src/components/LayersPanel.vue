<script setup lang="ts">
import { project, currentFrameIndex, currentLayerIndex } from '../editorState';
import type { Layer } from '../model';
import { triggerRef } from 'vue';


// The layers of the frame being edited. Position 0 is the bottom layer
function getLayers(): Layer[]
{
  return project.value.frames[currentFrameIndex.value].layers;
}

function selectLayer(index: number):void
{
    currentLayerIndex.value = index;
}

function toggleVisibility(layer: Layer):void
{
    layer.visible = !layer.visible;
    triggerRef(project);
}

function showVisible(layer: Layer):string
{
  return layer.visible === true ? "●" : "○";
}

</script>


<template>
  <section class="layers-panel">
    <h2 class="layers-heading">Layers</h2>

    <div class="layer-scroll">
      <ul class="layer-list">
        <li v-for="(layer, layerIndex) in getLayers()" :key="layer.id" class="layer-row">
          <button type="button" class="visibility-button" :aria-pressed="layer.visible" @click="toggleVisibility(layer)" title="Show or hide this layer">{{ showVisible(layer) }}</button>
          <button type="button" class="layer-button" :class="{ current: layerIndex === currentLayerIndex }" @click="selectLayer(layerIndex)">{{ layer.name }}</button>
        </li>
      </ul>
    </div>
  </section>
</template>


<style scoped>
.layers-panel
{
  margin-top: 8px;           /* space between the colour editor and this */
}

.layers-heading
{
  margin: 0 0 4px 0;         /* only a little space, below the heading */
  font-size: 14px;
}

/* Long lists scroll in here instead of making the whole panel taller */
.layer-scroll
{
  max-height: 160px;
  overflow-y: auto;          /* a scrollbar, only when it's needed */
  border: 2px solid #000000;
}

.layer-list
{
  display: flex;
  flex-direction: column-reverse;   /* first item at the bottom, last at the top */
  margin: 0;
  padding: 0;                /* removes the list's indent */
  list-style: none;          /* removes the bullets */
}

.layer-button
{
  flex: 1;                   /* takes all the width the visibility button leaves */
  padding: 4px;
  border: none;
  border-radius: 0;
  background-color: #ffffff;
  color: #000000;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

/* One layer: the visibility button, then the name */
.layer-row
{
  display: flex;
}

.visibility-button
{
  width: 24px;
  padding: 4px 0;
  border: none;
  border-right: 2px solid #000000;
  border-radius: 0;
  background-color: #ffffff;
  color: #000000;
  font-size: 12px;
  cursor: pointer;
}

/* The layer you're drawing on */
.layer-button.current
{
  background-color: #333355;
  color: #ffffff;
}
</style>