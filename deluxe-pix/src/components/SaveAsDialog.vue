<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { saveAsDialogRequestCount, currentProjectName } from '../editorState';
import { saveCurrentProjectAs } from '../saveCurrentProject';

// Vue fills these with the elements once they're on the page (ref="..." in the template)
const dialog = ref<HTMLDialogElement | null>(null);
const nameInput = ref<HTMLInputElement | null>(null);

// What's typed in the name field
const newName = ref('');

async function openDialog(): Promise<void>
{
  if (dialog.value === null)
  {
    return;
  }

  // Start from the current name, so a small change is quick
  newName.value = currentProjectName.value;
  dialog.value.showModal();

  // Vue writes newName into the field on its next update, not right away.
  // Wait for that, or select() would select the old text.
  await nextTick();

  if (nameInput.value === null)
  {
    return;
  }

  // showModal() already put the focus in the field; selecting the text means typing replaces it
  nameInput.value.select();
}

function closeDialog(): void
{
  if (dialog.value === null)
  {
    return;
  }

  dialog.value.close();
}


// Runs on the Save button, and on Enter in the name field
function handleSubmit(): void
{
  closeDialog();
  saveCurrentProjectAs(newName.value);
}

// Someone asked for the Save As dialog (File → Save as, Ctrl+Shift+S)
watch(saveAsDialogRequestCount, openDialog);

</script>


<template>
  <dialog ref="dialog" class="save-as-dialog">
    <h2>Save as</h2>

    <!-- .prevent stops the browser's own submit, which would reload the page -->
    <form @submit.prevent="handleSubmit">
      <label>
        Project name
        <input ref="nameInput" type="text" v-model.trim="newName">
      </label>

      <button type="submit">Save</button>
      <!-- type="button", or this would submit the form too -->
      <button type="button" @click="closeDialog">Cancel</button>
    </form>
  </dialog>
</template>

<style scoped>
.save-as-dialog
{
  border: 2px solid;
}

.save-as-dialog::backdrop
{
  background: #55445588;
}
</style>
