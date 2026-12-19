<script setup lang="ts">
import { ref, watch } from 'vue';
import ProjectList from './ProjectList.vue';
import { openProjectDialogRequestCount } from '../editorState';

// Vue fills this with the <dialog> element once it's on the page (ref="dialog" in the template)
const dialog = ref<HTMLDialogElement | null>(null);

// Whether the list exists right now. It sits under v-if, so it's created fresh every time
// the dialog opens, and reads the saved projects again (a project saved a minute ago shows up).
const isOpen = ref(false);

function openDialog(): void
{
  if (dialog.value === null)
  {
    return;
  }

  isOpen.value = true;
  dialog.value.showModal();
}

function closeDialog(): void
{
  if (dialog.value === null)
  {
    return;
  }

  dialog.value.close();
}

// Runs whenever the dialog closes, whichever way: a project opened, Cancel or Esc.
// Removing the list here means the next opening gets a fresh one.
function handleClose(): void
{
  isOpen.value = false;
}

// Someone asked for the Open dialog (File → Open…, a shortcut later)
watch(openProjectDialogRequestCount, openDialog);
</script>

<template>
  <dialog ref="dialog" class="open-project-dialog" @close="handleClose">
    <template v-if="isOpen">
      <ProjectList heading="Open project" can-delete @opened="closeDialog" />
      
      <!-- The New form has its own Back/Cancel button; the list doesn't, so the dialog adds one -->
      <button type="button" @click="closeDialog">Cancel</button>
    </template>
  </dialog>
</template>

<style scoped>
.open-project-dialog
{
  border: 2px solid;
}

.open-project-dialog::backdrop
{
  background: #55445588;
}
</style>