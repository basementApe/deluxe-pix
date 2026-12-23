import { triggerRef } from 'vue';
import type { Frame, Layer } from './model';
import { project, currentLayerIndex } from './editorState';

// Puts a layer into a frame's list and selects it
export function insertLayer(frame: Frame, layer: Layer, position: number): void
{
  frame.layers.splice(position, 0, layer);
  currentLayerIndex.value = position;
  triggerRef(project);
}

// Takes a layer out of a frame's list and selects the one below it
export function removeLayer(frame: Frame, position: number): void
{
  // 1 = how many to remove. No third value, so nothing is put in
  frame.layers.splice(position, 1);

  // Never below 0, in case the bottom layer was removed
  currentLayerIndex.value = Math.max(0, position - 1);
  triggerRef(project);
}
