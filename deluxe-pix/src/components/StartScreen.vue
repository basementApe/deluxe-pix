<script setup lang="ts">
import { shallowRef, ref, onMounted } from 'vue';
import { loadProject } from '../loadProject';
import { listSavedProjects, loadSavedProject } from '../storage';
import type { SavedProject } from '../model';
import NewProjectForm from './NewProjectForm.vue';


// Vue fills this with the <dialog> element once it's on the page (ref="dialog" in the template)
const dialog = ref<HTMLDialogElement | null>(null);

// Which view the dialog shows: the start buttons, the New form, or the Open view
type StartScreenView = 'start' | 'new' | 'open';

const view = ref<StartScreenView>('start');

// The saved projects, newest first. Empty until they've been read from the database.
// shallowRef, so Vue doesn't wrap the projects inside (wrapped objects can't be saved again).
const savedProjects = shallowRef<SavedProject[]>([]);

// function newProject(name: string, width: number, height: number, colorMode: ColorMode, frameCount: number, layerCount: number, fps: number): void
// {
//   // Safety net: the typed values, clamped to the current limits (the @change handlers normally did this already)
//   width = fixWholeNumber(width, 1, widthMax.value, fallbackWidth);
//   height = fixWholeNumber(height, 1, heightMax.value, fallbackHeight);
//   frameCount = fixWholeNumber(frameCount, 1, framesMax.value, fallbackFrames);
//   layerCount = fixWholeNumber(layerCount, 1, layersMax.value, fallbackLayers);
//   fps = fixWholeNumber(fps, 1, maximumFps, fallbackFps);

//   loadProject(createNewProject(width, height, colorMode, frameCount, layerCount, fps), null, name);
//   closeStartScreen();
// }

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

  // Fetch the list each time the start screen opens, so it's up to date
  refreshSavedProjects();
}

// Show the start screen as soon as the app appears
onMounted(openStartScreen);


// Reads the list of saved projects; the template updates once it arrives
async function refreshSavedProjects(): Promise<void>
{
  savedProjects.value = await listSavedProjects();
}

// "16/12/2026, 14:05:31", or however this computer shows dates
function formatSavedAt(savedAt: number): string
{
  return new Date(savedAt).toLocaleString();
}

async function openSavedProject(id: string): Promise<void>
{
  const record = await loadSavedProject(id);

  if (record === undefined)
  {
    return;
  }

  loadProject(record.project, id, record.name);
  closeStartScreen();
}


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

      <section v-if="savedProjects.length > 0" class="recent-projects">
        <h2>Recent</h2>
        <ul>
          <li v-for="savedProject in savedProjects.slice(0, 5)" :key="savedProject.id">
            <button type="button" class="recent-project" @click="openSavedProject(savedProject.id)">
              <span class="recent-name">{{ savedProject.name }}</span>
              <span class="recent-date">{{ formatSavedAt(savedProject.savedAt) }}</span>
            </button>
          </li>
        </ul>
      </section>
    </div>

    <div v-else-if="view === 'open'" class="open-view">
      <section v-if="savedProjects.length > 0">
        <h2>Open project</h2>
        <ul>
          <li v-for="savedProject in savedProjects" :key="savedProject.id">
            <button type="button" class="open-project" @click="openSavedProject(savedProject.id)">
              <span class="open-name">{{ savedProject.name }}</span>
              <span class="open-date">{{ formatSavedAt(savedProject.savedAt) }}</span>
            </button>
          </li>
        </ul>
      </section>
      <section v-else>
        <h2>No saved projects</h2>
      </section>
      <button type="button" @click="view='start'">Back</button>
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