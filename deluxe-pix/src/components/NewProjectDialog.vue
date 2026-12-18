<script setup lang="ts">
import { ref, watch } from 'vue';
import NewProjectForm from './NewProjectForm.vue';
import { newProjectDialogRequestCount } from '../editorState';

// Vue fills this with the <dialog> element once it's on the page (ref="dialog" in the template)
const dialog = ref<HTMLDialogElement | null>(null);

// Whether the form exists right now. It sits under v-if, so it's created fresh,
// with its default values, every time the dialog opens.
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

// Runs whenever the dialog closes, whichever way: Create, Back or Esc.
// Removing the form here means the next opening gets a fresh one.
function handleClose(): void
{
  isOpen.value = false;
}

// Someone asked for the New dialog (File → New, …)
watch(newProjectDialogRequestCount, openDialog);
</script>

<template>
  <dialog ref="dialog" class="new-project-dialog" @close="handleClose">
    <h2>New project</h2>
    <NewProjectForm v-if="isOpen" @created="closeDialog" @cancel="closeDialog" cancel-label="Cancel" />
  </dialog>
</template>

<style scoped>
.new-project-dialog
{
  border: 2px solid;
}

.new-project-dialog::backdrop
{
  background: #55445588;
}
</style>