<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { project, currentFrameIndex, currentLayerIndex, layerSettingsDialogRequestCount } from '../editorState';
import { renameLayer } from '../layerEditing';

// Vue fills these with the elements once they're on the page
const dialog = ref<HTMLDialogElement | null>(null);
const nameInput = ref<HTMLInputElement | null>(null);

// What's typed in the name field. The layer itself doesn't change while typing
const newName = ref('');

async function openDialog(): Promise<void>
{
  if (dialog.value === null)
  {
    return;
  }

  // The cogwheel selected its layer first, so the selected layer is the right one
  const frame = project.value.frames[currentFrameIndex.value];
  const layer = frame.layers[currentLayerIndex.value];

  newName.value = layer.name;
  dialog.value.showModal();

  // Wait until Vue has written the name into the field, then select it
  await nextTick();

  if (nameInput.value === null)
  {
    return;
  }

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

// Runs on the OK button, and on Enter in the name field
function handleSubmit(): void
{
  renameLayer(newName.value);
  closeDialog();
}

watch(layerSettingsDialogRequestCount, openDialog);

</script>


<template>
  <dialog ref="dialog" class="layer-settings-dialog">
    <h2>Layer settings</h2>

    <form @submit.prevent="handleSubmit">
      <label>
        Layer name
        <input ref="nameInput" type="text" v-model.trim="newName">
      </label>

      <button type="submit" @click="renameLayer(newName)">OK</button>
      <button type="button" @click="closeDialog">Cancel</button>
    </form>
  </dialog>
</template>


<style scoped>
.layer-settings-dialog
{
  border: 2px solid;
}

.layer-settings-dialog::backdrop
{
  background: #55445588;
}
</style>