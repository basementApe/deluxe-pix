<script setup lang="ts">
import { ref, onMounted } from 'vue';
import NewProjectForm from './NewProjectForm.vue';
import ProjectList from './ProjectList.vue';


// Vue fills this with the <dialog> element once it's on the page (ref="dialog" in the template)
const dialog = ref<HTMLDialogElement | null>(null);

// Which view the dialog shows: the start buttons, the New form, or the Open view
type StartScreenView = 'start' | 'new' | 'open';

const view = ref<StartScreenView>('start');


function closeStartScreen(): void
{
    if (dialog.value === null)
    {
      return;
    }
    dialog.value.close();
}

function showNewForm(): void
{
  view.value = 'new';
}

function openStartScreen(): void
{
  if (dialog.value === null)
  {
    return;
  }

  // Opens it as a modal: on top of everything, and the editor behind it can't be clicked
  dialog.value.showModal();

}

// Show the start screen as soon as the app appears
onMounted(openStartScreen);


function showOpenView():void
{
  view.value = 'open';
}

function resetView():void
{
  view.value = 'start';
}

</script>

<template>
  <dialog ref="dialog" class="start-screen" @close="resetView">
    <h1>Pixulhu</h1>

    <button type="button" @click="closeStartScreen">Close</button>

    <div v-if="view === 'start'" class="start-buttons">
      <button type="button" @click="showNewForm">New</button>
      <button type="button" @click="showOpenView">Open</button>

      <ProjectList heading="Recent" :limit="5" @opened="closeStartScreen" />
    </div>

    <div v-else-if="view === 'open'" class="open-view">
      <ProjectList heading="Open project" can-delete @opened="closeStartScreen" />
      <button type="button" @click="resetView">Back</button>
    </div>

    <NewProjectForm v-else @created="closeStartScreen" @cancel="resetView" />
  </dialog>
</template>

<style scoped>
.start-screen
{
    border: 2px solid;
}

.start-screen h1
{
    font-size: 2rem;
}

.start-buttons
{
    display: flex;
    justify-content: center;
    gap: 10px;
}

.start-screen::backdrop
{
    background: #55445588;
}
</style>