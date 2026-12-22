<script setup lang="ts">
import ToolBar from './components/Toolbar.vue';
import ToolOptions from './components/ToolOptions.vue';
import CanvasViewport from './components/CanvasViewport.vue';
import PalettePanel from './components/PalettePanel.vue';
import StatusBar from './components/Statusbar.vue';
import { onMounted, onUnmounted } from 'vue';
import { undo, redo } from './history';
import StartScreen from './components/StartScreen.vue';
import { saveCurrentProject } from './saveCurrentProject';
import NewProjectDialog from './components/NewProjectDialog.vue';
import MenuBar from './components/MenuBar.vue';
import OpenProjectDialog from './components/OpenProjectDialog.vue';
import SaveAsDialog from './components/SaveAsDialog.vue';
import { requestSaveAsDialog, project, currentFrameIndex, currentLayerIndex, saveStatusText } from './editorState';

function handleKeyDown(event: KeyboardEvent)
{
  // TEMPORARY, until the layers panel exists: F2 goes to the next layer
  if (event.key === 'F2')
  {
    const layers = project.value.frames[currentFrameIndex.value].layers;
    let nextLayer = currentLayerIndex.value + 1;

    // Past the top layer: start again from the bottom one
    if (nextLayer >= layers.length)
    {
      nextLayer = 0;
    }

    currentLayerIndex.value = nextLayer;
    saveStatusText.value = 'Layer ' + (nextLayer + 1);
    return;
  }

  if (event.ctrlKey === false)
  {
    return;
  }

  // With Shift held, event.key is "Z" in capitals, so compare in lower case
  const key = event.key.toLowerCase();

  if (key === 's' && event.shiftKey === false)
  {
    event.preventDefault();
    saveCurrentProject();
    return;
  }
  else if (key === 's' && event.shiftKey === true)
  {
    event.preventDefault();
    requestSaveAsDialog();
    return;
  }

  // Only text fields have their own Ctrl+Z; sliders should use the app's undo
  if (event.target instanceof HTMLInputElement && event.target.type === 'text')
  {
    return;
  }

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

function startListening():void
{
  window.addEventListener('keydown', handleKeyDown);
}

function stopListening():void
{
  window.removeEventListener('keydown', handleKeyDown);
}

onMounted(startListening);
onUnmounted(stopListening);
</script>

<template>
  <div class="app">
    <MenuBar />
    <StartScreen />
    <NewProjectDialog />
    <OpenProjectDialog />
    <SaveAsDialog />
    <div class="tool-column">
      <ToolBar />
      <ToolOptions />
    </div>
    <CanvasViewport />
    <PalettePanel />
    <StatusBar />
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
  grid-template-rows: auto minmax(0, 1fr) auto;
  height: 100vh;
}

/* Tools with their settings below. Scrolls if the window is too low for both */
.tool-column
{
  overflow-y: auto;
}

.menubar
{
  grid-column: 1 / -1;
}

/* The status bar runs along the whole bottom row */
.statusbar
{
  grid-column: 1 / -1;
}

/* Phones in portrait: the palette panel floats over the canvas. Landscape keeps the desktop layout */
@media (orientation: portrait) and (max-width: 600px)
{
  .app
  {
    grid-template-columns: auto minmax(0, 1fr); /* toolbar, canvas; no palette column */
  }

  /* The canvas gets a fixed cell, so the panel can share it */
  .viewport
  {
    grid-column: 2;
    grid-row: 2;
  }

  .palette-panel
  {
    grid-column: 2;
    grid-row: 2;
    justify-self: end;
    align-self: start;
    z-index: 1;
    max-height: 100%;
    overflow-y: auto;
    background-color: var(--bg);
    border-left: 2px solid #000000;
    border-bottom: 2px solid #000000;
  }
}
</style>

