<script setup lang="ts">
import ToolBar from './components/Toolbar.vue';
import CanvasViewport from './components/CanvasViewport.vue';
</script>

<template>
  <div class="app">
    <ToolBar />
    <CanvasViewport />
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
  grid-template-columns: auto 1fr; /* toolbar as wide as it needs, canvas takes the rest */
  height: 100vh;
}
</style>