<script setup lang="ts">
import { activeToolName } from '../editorState';
import type { ToolName } from '../tools/tools';

// Vite turns an image import into the image's URL, as a string
import pencilIcon from '../assets/icons/pencil.png';
import pencilPressedIcon from '../assets/icons/pencil_pressed.png';
import eraserIcon from '../assets/icons/eraser.png';
import eraserPressedIcon from '../assets/icons/eraser_pressed.png';
import eyedropperIcon from '../assets/icons/eyedropper.png';
import eyedropperPressedIcon from '../assets/icons/eyedropper_pressed.png';
import rectSelectIcon from '../assets/icons/rectselect.png';
import rectSelectPressedIcon from '../assets/icons/rectselect_pressed.png';
import bucketIcon from '../assets/icons/bucket.png';
import bucketPressedIcon from '../assets/icons/bucket_pressed.png';
import magnifyIcon from '../assets/icons/zoom.png';
import magnifyPressedIcon from '../assets/icons/zoom_pressed.png';
import lineIcon from '../assets/icons/line.png';
import linePressedIcon from '../assets/icons/line_pressed.png';

interface ToolButton
{
  name: ToolName;
  label: string;
  icon: string;
  pressedIcon: string;
}

const toolButtons: ToolButton[] =
[
  {
    name: 'pencil',
    label: 'Pencil',
    icon: pencilIcon,
    pressedIcon: pencilPressedIcon,
  },
  {
    name: 'eraser',
    label: 'Eraser',
    icon: eraserIcon,
    pressedIcon: eraserPressedIcon,
  },
  {
    name: 'eyedropper',
    label: 'Eyedropper',
    icon: eyedropperIcon,
    pressedIcon: eyedropperPressedIcon,
  },
  {
    name: 'rectselect',
    label: 'Rectangle Select',
    icon: rectSelectIcon,
    pressedIcon: rectSelectPressedIcon,
  },
  {
    name: 'paintbucket',
    label: 'Paint Bucket',
    icon: bucketIcon,
    pressedIcon: bucketPressedIcon,
  },
  {
    name: 'magnify',
    label: 'Magnifying Glass',
    icon: magnifyIcon,
    pressedIcon: magnifyPressedIcon,
  },
  {
    name: 'line',
    label: 'Line Tool',
    icon: lineIcon,
    pressedIcon: linePressedIcon,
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

function getButtonIcon(toolButton: ToolButton):string
{
  if (isActive(toolButton.name))
  {
    return toolButton.pressedIcon;
  }
  return toolButton.icon;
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
      <img :src="getButtonIcon(toolButton)" :alt="toolButton.label" />
    </button>
  </nav>
</template>

<style scoped>
.toolbar
{
  display: grid;
  grid-template-rows: repeat(6, 32px);  /* six icons per column */
  grid-auto-flow: column;               /* fill downwards, then start the next column */
  grid-auto-columns: 32px;              /* every column is one icon wide */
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
