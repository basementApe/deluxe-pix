<script setup lang="ts">
import { shallowRef, ref, onMounted } from 'vue';
import { loadProject } from '../loadProject';
import { listSavedProjects, loadSavedProject, deleteSavedProject } from '../storage';
import type { SavedProject } from '../model';

// Values the parent passes in, like HTML attributes: <ProjectList heading="Recent" :limit="5" />
// limit has a ?, so it's optional. Left out, it is undefined, which here means "show all".
// canDelete shows a Delete button on each row; left out, it's undefined, which v-if treats as false.
// defineProps is built into <script setup>, so it needs no import.
const props = defineProps<
{
  heading?: string;
  limit?: number;
  canDelete?: boolean;
}>();

// The events this list can send to whatever is showing it (none carry values)
const emit = defineEmits<
{
  opened: [];
}>();

// The saved projects, newest first.
// shallowRef, so Vue doesn't wrap the projects inside (wrapped objects can't be saved again).
const savedProjects = shallowRef<SavedProject[]>([]);

// False until the database has answered, so "No saved projects" doesn't flash up first
const hasLoaded = ref(false);

async function refreshSavedProjects(): Promise<void>
{
  savedProjects.value = await listSavedProjects();
  hasLoaded.value = true;
}

// Read the list each time this component appears, so it's always up to date
onMounted(refreshSavedProjects);

// The projects to show: all of them, or only the first `limit`
function getShownProjects(): SavedProject[]
{
  if (props.limit === undefined)
  {
    return savedProjects.value;         // undefined = return ALL!
  }

  return savedProjects.value.slice(0, props.limit);
}

// "18/12/2026, 14:05:31", or however this computer shows dates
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

  // Tell the parent we're done. The parent decides what closes.
  emit('opened');
}

// Asks first, then deletes the saved project and reads the list again, so it disappears from the list
async function deleteProject(savedProject: SavedProject): Promise<void>
{
  // OK returns true, Cancel returns false
  const confirmed = window.confirm('Delete "' + savedProject.name + '"? This can\'t be undone.');

  if (confirmed === false)
  {
    return;
  }

  await deleteSavedProject(savedProject.id);

  // savedProjects still holds the old list; read it again from the database
  await refreshSavedProjects();
}

</script>

<template>
  <section class="project-list">
    <h2 v-if="heading !== undefined">{{ heading }}</h2>

    <ul v-if="savedProjects.length > 0">
      <li v-for="savedProject in getShownProjects()" :key="savedProject.id">
        <button type="button" class="project-button" @click="openSavedProject(savedProject.id)">
          <span class="project-name">{{ savedProject.name }}</span>
          <span class="project-date">{{ formatSavedAt(savedProject.savedAt) }}</span>
        </button>
        <button v-if="canDelete" type="button" class="delete-button" @click="deleteProject(savedProject)">Delete</button>
      </li>
    </ul>

    <p v-else-if="hasLoaded">No saved projects</p>
  </section>
</template>

<style scoped>
/* Each row: the project button, then Delete at its right */
.project-list li
{
  display: flex;   /* puts the row's buttons side by side */
  gap: 8px;        /* space between them */
}

.project-button
{
  flex: 1;         /* grows to fill the row's width, minus what Delete needs */
}
</style>
