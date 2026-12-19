<script setup lang="ts">
import { shallowRef, ref, onMounted } from 'vue';
import { loadProject } from '../loadProject';
import { listSavedProjects, loadSavedProject } from '../storage';
import type { SavedProject } from '../model';

// Values the parent passes in, like HTML attributes: <ProjectList heading="Recent" :limit="5" />
// limit has a ?, so it's optional. Left out, it is undefined, which here means "show all".
// defineProps is built into <script setup>, so it needs no import.
const props = defineProps<
{
  heading?: string;
  limit?: number;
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
      </li>
    </ul>

    <p v-else-if="hasLoaded">No saved projects</p>
  </section>
</template>
