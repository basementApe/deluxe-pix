<script setup lang="ts">
import ToolBar from './components/Toolbar.vue';
import CanvasViewport from './components/CanvasViewport.vue';
import PalettePanel from './components/PalettePanel.vue';
</script>

<template>
  <div class="app">
    <ToolBar />
    <CanvasViewport />
    <PalettePanel />
  </div>
</template>

<style>
body
{
  margin: 0;
}

.app
{
  display: grid;
  grid-template-columns: auto 1fr auto; /* toolbar, canvas, palette */  height: 100vh;
}
</style>

