<script setup lang="ts">
import ToolBar from './components/Toolbar.vue';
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
import { requestSaveAsDialog } from './editorState';

function handleKeyDown(event: KeyboardEvent)
{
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
    <ToolBar />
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

.menubar
{
  grid-column: 1 / -1;
}

/* The status bar runs along the whole bottom row */
.statusbar
{
  grid-column: 1 / -1;
}
</style>

