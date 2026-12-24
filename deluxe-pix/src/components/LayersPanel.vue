<script setup lang="ts">
import { project, currentFrameIndex, currentLayerIndex, requestLayerSettingsDialog } from '../editorState';
import type { Layer } from '../model';
import { ref, nextTick, triggerRef } from 'vue';
import { opacityMin, opacityMax } from '../editorState';
import PixelSlider from './PixelSlider.vue';
import { addLayer, deleteLayer, renameLayer } from '../layerEditing';

// The layers of the frame being edited. Position 0 is the bottom layer
function getLayers(): Layer[]
{
  return project.value.frames[currentFrameIndex.value].layers;
}

// The layer being edited: the one the opacity slider belongs to
function getCurrentLayer(): Layer
{
  return getLayers()[currentLayerIndex.value];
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

function setOpacity(newOpacity: number):void
{
  const layer = getCurrentLayer();
  // Whole numbers only, because the layers store opacity in a Uint8Array
  const opacity = Math.round(Math.max(opacityMin, Math.min(newOpacity, opacityMax)));

  layer.opacity = opacity;
  triggerRef(project);
}

function applyTypedOpacity(event: Event): void
{
  const layer = getCurrentLayer();
  const input = event.target as HTMLInputElement;
  let currentValue = layer.opacity;
  const text = input.value.trim();
  const typedValue = Number(text);

  // Not a whole number (empty, letters, 1.5): show the current value again.
  // The empty check is needed because Number('') is 0, not an error.
  if (text === '' || Number.isInteger(typedValue) === false)
  {
    input.value = String(currentValue);
    return;
  }

  let value = typedValue;

  value = Math.max(opacityMin, Math.min(value, opacityMax));

  // Vue only rewrites the field when the bound value changes, so show the final number ourselves
  input.value = String(value);

  setOpacity(value);
}

// True while the selected layer's name is a text field
const isRenaming = ref(false);

// What's typed in the field. The layer itself doesn't change while typing
const nameDraft = ref('');

// The name field. A list, because it sits inside a v-for
const nameInputs = ref<HTMLInputElement[]>([]);

// Runs on a double-click on a layer's name
async function startRename(): Promise<void>
{
  nameDraft.value = getCurrentLayer().name;
  isRenaming.value = true;

  // The field doesn't exist until Vue has updated the page
  await nextTick();

  // Only one row shows the field, so it's always first in the list
  nameInputs.value[0].focus();
  nameInputs.value[0].select();
}

function openLayerSettings(layerindex: number):void
{
  requestLayerSettingsDialog();
  selectLayer(layerindex);
}

function cancelRename():void
{
  isRenaming.value = false;
}

function finishRename():void
{
  // Esc already closed the field: nothing to save
  if (isRenaming.value === false)
    return;

  renameLayer(nameDraft.value);
  isRenaming.value = false;
}

</script>


<template>
  <section class="layers-panel">
    <h2 class="layers-heading">Layers</h2>

    <div class="opacity-row">
      <span>Opacity</span>
      <PixelSlider
        class="opacity-slider"
        label="Layer opacity"
        :value="getCurrentLayer().opacity"
        :min="opacityMin"
        :max="opacityMax"
        :disabled="false"
        thumb-color="#CC3333"
        @input="setOpacity($event)"
      />
      <input
        type="text"
        inputmode="numeric"
        maxlength="3"
        class="opacity-value"
        aria-label="Layer opacity value"
        :value="getCurrentLayer().opacity"
        @change="applyTypedOpacity"
      />
    </div>

    <div class="layer-actions">
      <button type="button" class="layer-action" title="Add layer" @click="addLayer('Layer ' + (getLayers().length + 1))">+</button>
      <button type="button" class="layer-action" title="Delete layer" :disabled="getLayers().length === 1" @click="deleteLayer">−</button>
    </div>
    <div class="layer-scroll">
      <ul class="layer-list">
        <li v-for="(layer, layerIndex) in getLayers()" :key="layer.id" class="layer-row">
          <button type="button" class="visibility-button" :aria-pressed="layer.visible" @click="toggleVisibility(layer)" title="Show or hide this layer">{{ showVisible(layer) }}</button>
          <input
            v-if="isRenaming && layerIndex === currentLayerIndex"
            ref="nameInputs"
            type="text"
            class="name-input"
            aria-label="Layer name"
            v-model.trim="nameDraft"
            @keydown.enter="finishRename"
            @keydown.esc="cancelRename"
            @blur="finishRename"
          />
          <button v-else type="button" class="layer-button" :class="{ current: layerIndex === currentLayerIndex }" @click="selectLayer(layerIndex)" @dblclick="startRename">{{ layer.name }}</button>
          <button type="button" class="settings-button" :class="{ current: layerIndex === currentLayerIndex }" title="Layer settings" @click="openLayerSettings(layerIndex)">⚙</button>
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

/* Name, slider and number on one line */
.opacity-row
{
  display: flex;
  align-items: center;       /* lines them up vertically */
  gap: 4px;
  margin-bottom: 4px;
  font-family: monospace;
  font-size: 12px;
}

.opacity-slider
{
  flex: 1;                   /* takes the width the name and number leave */
  min-width: 0;              /* lets it shrink instead of pushing the number out */
}

/* Small, flat arrows, the same as in ToolOptions.vue */
.opacity-row :deep(.step-button)
{
  flex: 0 0 10px;
  padding: 0;
  border: 0;
  background: none;
}

.opacity-value
{
  box-sizing: border-box;
  width: calc(3ch + 8px);    /* three digits, plus padding and border */
  height: 18px;
  padding: 0 2px;
  border: 2px solid #000000;
  border-radius: 0;
  font-family: monospace;
  font-size: inherit;
  text-align: right;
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
  flex: 1;                   /* takes all the width the other two buttons leave */
  width: 0;                  /* the name's length no longer affects the panel's width */
  min-width: 0;              /* lets the button be narrower than its text */
  overflow: hidden;          /* cuts off what doesn't fit */
  text-overflow: ellipsis;   /* shows … where it was cut */
  white-space: nowrap;       /* keeps the name on one line */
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

/* The name, while it's being edited */
.name-input
{
  flex: 1;                   /* the same width as the name button it replaces */
  width: 0;
  min-width: 0;
  box-sizing: border-box;
  padding: 2px;              /* 2px padding + 2px border = the button's 4px */
  border: 2px solid #000000;
  border-radius: 0;
  background-color: #ffffff;
  color: #000000;
  font-size: 12px;
}

/* The layer you're drawing on */
.layer-button.current
{
  background-color: #333355;
  color: #ffffff;
}

/* Plus at the left end, minus at the right end */
.layer-actions
{
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}

.layer-action
{
  width: 32px;
  height: 24px;
  padding: 0;
  border: 2px solid #000000;
  border-radius: 0;
  background-color: #ffffff;
  color: #000000;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}

/* Minus, when there is only one layer left */
.layer-action:disabled
{
  color: #999999;
  border-color: #999999;
  cursor: default;
}

/* The cogwheel at the right end of each layer row */
.settings-button
{
  width: 24px;                      /* same width as the show/hide button */
  padding: 4px 0;
  border: none;
  border-left: 2px solid #000000;   /* the line between the name and the cogwheel */
  border-radius: 0;
  background-color: #ffffff;
  color: #000000;
  font-size: 12px;
  cursor: pointer;
}
</style>