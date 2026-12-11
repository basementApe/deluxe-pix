<script setup lang="ts">
import ToolBar from './components/Toolbar.vue';
import CanvasViewport from './components/CanvasViewport.vue';
import PalettePanel from './components/PalettePanel.vue';
import { onMounted, onUnmounted } from 'vue';
import { undo, redo } from './history';

function handleKeyDown(event: KeyboardEvent)
{
  // Let text fields (like the upcoming hex input) keep their own Ctrl+Z
  if (event.target instanceof HTMLInputElement)
  {
    return;
  }

  if (event.ctrlKey === false)
  {
    return;
  }

  // With Shift held, event.key is "Z" in capitals, so compare in lower case
  const key = event.key.toLowerCase();

  if (key === 'z' && event.shiftKey === false)
  {
    event.preventDefault();
    undo();
  }
  else if (key === 'y' || (key === 'z' && event.shiftKey === true))
  {
    event.preventDefault();
    redo();
  }
}

function startListening()
{
  window.addEventListener('keydown', handleKeyDown);
}

function stopListening()
{
  window.removeEventListener('keydown', handleKeyDown);
}

onMounted(startListening);
onUnmounted(stopListening);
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
  grid-template-columns: auto minmax(0, 1fr) auto; /* toolbar, canvas, palette */
  grid-template-rows: minmax(0, 1fr);
  height: 100vh;
}
</style>

