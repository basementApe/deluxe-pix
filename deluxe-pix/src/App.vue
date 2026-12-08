<script setup lang="ts">
import { shallowRef, ref } from 'vue';
import CanvasViewport from './components/CanvasViewport.vue';
import type { Project } from './model';

const W = 64, H = 64;
const bg = new Uint8Array(W * H).fill(1);      // fill with colour 1
const fg = new Uint8Array(W * H);               // all 0 = transparent
for (let y = 8; y < 16; y++)
  for (let x = 8; x < 16; x++) fg[y * W + x] = 2; // a square of colour 2

const project = shallowRef<Project>({
  width: W, height: H,
  transparentIndex: 0,
  palette: ['#000000', '#AA9A90', '#B8CC66'],
  frames: [{ id: 'f1', delay: 100, layers: [
    { id: 'l1', name: 'Background', visible: true, pixels: bg },
    { id: 'l2', name: 'Layer 1',    visible: true, pixels: fg },
  ]}],
});

const version = ref(0);

function randomPixel() {
  const layer = project.value.frames[0].layers[1];
  layer.pixels[Math.floor(Math.random() * W * H)] = 2;
  version.value++;
}
</script>

<template>
  <button @click="randomPixel">Add pixel</button>
  <CanvasViewport :project="project" :frame-index="0" :zoom="4" :version="version" />
</template>