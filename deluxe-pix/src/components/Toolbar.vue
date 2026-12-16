<script setup lang="ts">
import { activeToolName } from '../editorState';
import type { ToolName } from '../tools/tools';

// Vite turns an image import into the image's URL, as a string
import pencilIcon from '../assets/icons/pencil.png';
import eraserIcon from '../assets/icons/eraser.png';
import eyedropperIcon from '../assets/icons/eyedropper.png';
import rectSelectIcon from '../assets/icons/rectselect.png';
import bucketIcon from '../assets/icons/bucket.png';
import magnifyIcon from '../assets/icons/zoom.png';
import lineIcon from '../assets/icons/line.png';

interface ToolButton
{
  name: ToolName;
  label: string;
  icon: string;
}

const toolButtons: ToolButton[] =
[
  {
    name: 'pencil',
    label: 'Pencil',
    icon: pencilIcon,
  },
  {
    name: 'eraser',
    label: 'Eraser',
    icon: eraserIcon,
  },
  {
    name: 'eyedropper',
    label: 'Eyedropper',
    icon: eyedropperIcon,
  },
  {
    name: 'rectselect',
    label: 'Rectangle Select',
    icon: rectSelectIcon,
  },
  {
    name: 'paintbucket',
    label: 'Paint Bucket',
    icon: bucketIcon,
  },
  {
    name: 'magnify',
    label: 'Magnifying Glass',
    icon: magnifyIcon,
  },
  {
    name: 'line',
    label: 'Line Tool',
    icon: lineIcon,
  },
];

function selectTool(name: ToolName)
{
  activeToolName.value = name;
}

function isActive(name: ToolName)
{
  return activeToolName.value === name;
}
</script>

<template>
  <nav class="toolbar" aria-label="Tools">
    <button
      v-for="toolButton in toolButtons"
      :key="toolButton.name"
      type="button"
      class="tool-button"
      :class="{ active: isActive(toolButton.name) }"
      :aria-pressed="isActive(toolButton.name)"
      :title="toolButton.label"
      @click="selectTool(toolButton.name)"
    >
      <img :src="toolButton.icon" :alt="toolButton.label" />
    </button>
  </nav>
</template>

<style scoped>
.toolbar
{
  display: flex;
  flex-direction: column;
  padding: 4px;
}

.tool-button
{
  padding: 0;
  border: 0px solid transparent;
  background: none;
  cursor: pointer;
}

.tool-button.active
{
  border-color: #6f78ff;
  background: rgba(111, 120, 255, 0.2);
}

.tool-button img
{
  display: block;

  /* 32×32 icons at exactly 2× */
  width: 32px;
  height: 32px;

  /* Keep pixels sharp instead of blurring them when scaled */
  image-rendering: pixelated;
}
</style>
