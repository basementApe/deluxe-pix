<script setup lang="ts">
import { project, zoom, pointerPosition, saveStatusText } from '../editorState';

// "X: 12  Y: 5", or a dash when the pointer isn't over the canvas
function getPositionText(): string
{
  if (pointerPosition.value === null)
  {
    return 'X: –  Y: –';
  }

  return 'X: ' + pointerPosition.value.x + '  Y: ' + pointerPosition.value.y;
}

</script>

<template>
  <footer class="statusbar">
    <span class="status-item position">{{ getPositionText() }}</span>
    <span class="status-item">{{ project.width }} × {{ project.height }}</span>
    <span class="status-item">Zoom: {{ zoom * 100 }}%</span>
    <span class="status-item" v-if="saveStatusText">{{ saveStatusText }}</span>
  </footer>
</template>

<style scoped>
.statusbar
{
  display: flex;
  gap: 24px;
  padding: 2px 8px;
  border-top: 1px solid #999999;
  font-family: monospace;
  font-size: 14px;
  white-space: pre; /* keep the double spaces between X and Y */
}

/* Wide enough for "X: 1234  Y: 1234", so the items next to it
   don't shift around as the numbers change length */
.position
{
  min-width: 17ch;
}
</style>