<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue';
import type { Project } from '../model';
import { drawFrame } from '../render/renderer';

const props = defineProps<{
  project: Project;
  frameIndex: number;
  zoom: number;
  version: number; // bump this to force a redraw
}>();

const canvas = ref<HTMLCanvasElement | null>(null);
let context: CanvasRenderingContext2D | null = null;

function render() {
  if (!context) return;
  drawFrame(context, props.project, props.project.frames[props.frameIndex]);
}

onMounted(() => {
  context = canvas.value!.getContext('2d');
  render();
});

// Changing a canvas's width/height clears it, so wait for the DOM update first
watch(
  () => [props.frameIndex, props.version, props.project.width, props.project.height],
  () => nextTick(render),
);
</script>

<template>
  <div class="viewport">
    <canvas
      ref="canvas"
      :width="project.width"
      :height="project.height"
      :style="{ width: project.width * zoom + 'px', height: project.height * zoom + 'px' }"
    />
  </div>
</template>

<style scoped>
.viewport {
  display: grid;
  place-items: center;
  overflow: auto;
  height: 100%;
}
canvas {
  image-rendering: pixelated;
  /* checkerboard so transparent areas are visible */
  background: repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 16px 16px;
}
</style>
