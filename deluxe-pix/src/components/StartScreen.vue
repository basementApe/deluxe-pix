<script setup lang="ts">
import { shallowRef, ref, onMounted, computed } from 'vue';
import { createNewProject } from '../newProject';
import { loadProject } from '../loadProject';
import { listSavedProjects, loadSavedProject } from '../storage';
import type { SavedProject, ColorMode } from '../model';

// Vue fills this with the <dialog> element once it's on the page (ref="dialog" in the template)
const dialog = ref<HTMLDialogElement | null>(null);

// Which view the dialog shows: the start buttons, the New form, or the Open view
type StartScreenView = 'start' | 'new' | 'open';

const view = ref<StartScreenView>('start');

// The saved projects, newest first. Empty until they've been read from the database.
// shallowRef, so Vue doesn't wrap the projects inside (wrapped objects can't be saved again).
const savedProjects = shallowRef<SavedProject[]>([]);

const selectedBitdepth = ref('8-bit')

const bitdepthOptions = [
  '8-bit',
  '7-bit',
  '6-bit',
  '5-bit',
  '4-bit',
  '3-bit',
  '2-bit'
]

// The New form's fields, linked to the inputs with v-model
const newName = ref('Untitled');
const newWidth = ref(64);
const newHeight = ref(64);
const newColorMode = ref<ColorMode>('free');
const newFrames = ref(1);
const newLayers = ref(1);
const newFPS = ref(12);

const memoryLimit = 512 * 1024 * 1024;   // 512 MB max
const maximumWidth = 2048;
const maximumHeight = 2048;
const maximumFrames = 256;
const maximumLayers = 32;
const maximumFps = 60;
const fallbackWidth = 64;
const fallbackHeight = 64;
const fallbackFrames = 1;
const fallbackLayers = 1;
const fallbackFps = 12;


// The largest values allowed right now: 2048 for width/height, 100 for frames, 32 for layers. Less if the other fields use up most of the memory limit
const widthMax = computed(calculateWidthMax);
const heightMax = computed(calculateHeightMax);
const framesMax = computed(calculateFramesMax);
const layersMax = computed(calculateLayersMax);

// "Memory: 4.0 of 512 MB", updated while the form is filled in
const memoryText = computed(calculateMemoryText);

function calculateWidthMax(): number
{
  // Empty or nonsense fields count as their fallback, so the limits never turn into NaN
  const height = fixWholeNumber(newHeight.value, 1, maximumHeight, fallbackHeight);
  const frames = fixWholeNumber(newFrames.value, 1, maximumFrames, fallbackFrames);
  const layers = fixWholeNumber(newLayers.value, 1, maximumLayers, fallbackLayers);

  const widthThatFits = Math.floor(memoryLimit / (height * frames * layers));

  // Never above the field's own limit, never below 1
  return Math.max(1, Math.min(maximumWidth, widthThatFits));
}

function calculateHeightMax(): number
{
  // Empty or nonsense fields count as their fallback, so the limits never turn into NaN
  const width = fixWholeNumber(newWidth.value, 1, maximumWidth, fallbackWidth);
  const frames = fixWholeNumber(newFrames.value, 1, maximumFrames, fallbackFrames);
  const layers = fixWholeNumber(newLayers.value, 1, maximumLayers, fallbackLayers);

  const heightThatFits = Math.floor(memoryLimit / (width * frames * layers));

  // Never above the field's own limit, never below 1
  return Math.max(1, Math.min(maximumHeight, heightThatFits));
}

function calculateFramesMax(): number
{
  // Empty or nonsense fields count as their fallback, so the limits never turn into NaN
  const width = fixWholeNumber(newWidth.value, 1, maximumWidth, fallbackWidth);
  const height = fixWholeNumber(newHeight.value, 1, maximumHeight, fallbackHeight);
  const layers = fixWholeNumber(newLayers.value, 1, maximumLayers, fallbackLayers);

  const framesThatFit = Math.floor(memoryLimit / (width * height * layers));

  // Never above the field's own limit, never below 1
  return Math.max(1, Math.min(maximumFrames, framesThatFit));
}

function calculateLayersMax(): number
{
  // Empty or nonsense fields count as their fallback, so the limits never turn into NaN
  const width = fixWholeNumber(newWidth.value, 1, maximumWidth, fallbackWidth);
  const height = fixWholeNumber(newHeight.value, 1, maximumHeight, fallbackHeight);
  const frames = fixWholeNumber(newFrames.value, 1, maximumFrames, fallbackFrames);

  const layersThatFit = Math.floor(memoryLimit / (width * height * frames));

  // Never above the field's own limit, never below 1
  return Math.max(1, Math.min(maximumLayers, layersThatFit));
}


function calculateMemoryText(): string
{
  const width = fixWholeNumber(newWidth.value, 1, maximumWidth, fallbackWidth);
  const height = fixWholeNumber(newHeight.value, 1, maximumHeight, fallbackHeight);
  const frames = fixWholeNumber(newFrames.value, 1, maximumFrames, fallbackFrames);
  const layers = fixWholeNumber(newLayers.value, 1, maximumLayers, fallbackLayers);

  // One byte per pixel, for every layer of every frame
  const bytes = width * height * frames * layers;
  const limitInMegabytes = memoryLimit / (1024 * 1024);

  // Small projects would show "0.0 MB", so show kilobytes below 1 MB
  if (bytes < 1024 * 1024)
  {
    const kilobytes = Math.ceil(bytes / 1024);
    return 'Memory: ' + kilobytes + ' KB of ' + limitInMegabytes + ' MB';
  }

  // toFixed(1) turns the number into text with exactly one decimal: 3.75 becomes "3.8"
  const megabytes = bytes / (1024 * 1024);
  return 'Memory: ' + megabytes.toFixed(1) + ' of ' + limitInMegabytes + ' MB';
}


// Runs when an input value is committed: rounds and clamps it to the limit that applies right now
function fixWidthField(): void
{
  newWidth.value = fixWholeNumber(newWidth.value, 1, widthMax.value, fallbackWidth);
}

function fixHeightField(): void
{
  newHeight.value = fixWholeNumber(newHeight.value, 1, heightMax.value, fallbackHeight);
}

function fixFramesField(): void
{
  newFrames.value = fixWholeNumber(newFrames.value, 1, framesMax.value, fallbackFrames);
}

function fixLayersField(): void
{
  newLayers.value = fixWholeNumber(newLayers.value, 1, layersMax.value, fallbackLayers);
}

function fixFpsField(): void
{
  newFPS.value = fixWholeNumber(newFPS.value, 1, maximumFps, fallbackFps);
}

// Turns whatever is in a number field into a usable whole number:
// empty or nonsense gives the fallback, decimals are rounded, and the result is kept from minimum to maximum
function fixWholeNumber(value: number, minimum: number, maximum: number, fallback: number): number
{
  // Number.isFinite is false for NaN, Infinity and the empty string an empty field gives
  if (Number.isFinite(value) === false)
  {
    return fallback < maximum ? fallback : maximum;
  }

  // round to whole number and clamp it between the minimum and maximum
  let fixedValue = Math.max(Math.round(value), minimum);
  fixedValue = Math.min(fixedValue, maximum);

  return fixedValue;
}

function newProject(name: string, width: number, height: number, colorMode: ColorMode, frameCount: number, layerCount: number, fps: number): void
{
  // Safety net: the typed values, clamped to the current limits (the @change handlers normally did this already)
  width = fixWholeNumber(width, 1, widthMax.value, fallbackWidth);
  height = fixWholeNumber(height, 1, heightMax.value, fallbackHeight);
  frameCount = fixWholeNumber(frameCount, 1, framesMax.value, fallbackFrames);
  layerCount = fixWholeNumber(layerCount, 1, layersMax.value, fallbackLayers);
  fps = fixWholeNumber(fps, 1, maximumFps, fallbackFps);

  loadProject(createNewProject(width, height, colorMode, frameCount, layerCount, fps), null, name);
  closeStartScreen();
}

function closeStartScreen(): void
{
    if (dialog.value === null)
        return;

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

</script>

<template>
  <dialog ref="dialog" class="start-screen" @close="view='start'">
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

    <div v-else class="new-form">
        <label>
          Project name
          <input class="project-name" type="text" v-model.trim="newName">
        </label>
        <label>
        Width
        <input class="width-height" type="number" min="1" :max="widthMax" v-model.number="newWidth" @change="fixWidthField" />
        <span class="range">(1 - {{ widthMax }})</span>
        </label>

        <label>
        Height
        <input class="width-height" type="number" min="1" :max="heightMax" v-model.number="newHeight" @change="fixHeightField" />
        <span class="range">(1 - {{ heightMax }})</span>
        </label>

        <fieldset>
            <legend>Color Mode</legend>
            <label><input type="radio" value="free" v-model="newColorMode" /> Free</label>
            <label><input type="radio" value="indexed" v-model="newColorMode" /> Indexed</label>
        </fieldset>

        <fieldset>
            <legend>Color Bit-Depth</legend>
            <select v-model="selectedBitdepth">
                <option
                v-for="option in bitdepthOptions"
                :key="option"
                :value="option"
                >
                {{ option }}
                </option>
            </select>
        </fieldset>

        <fieldset class="anim-options">
            <legend>Animation</legend>
            <label>
            Frames:
            <input type="number" min="1" :max="framesMax" v-model.number="newFrames" @change="fixFramesField" />
            <span class="range">(1 - {{ framesMax }})</span>
            </label>
            <label>
            Layers per Frame:
            <input type="number" min="1" :max="layersMax" v-model.number="newLayers" @change="fixLayersField" />
            <span class="range">(1 - {{ layersMax }})</span>
            </label>
            <label>
            Frames per Second (fps):
            <input type="number" min="1" :max="maximumFps" v-model.number="newFPS" @change="fixFpsField" />
            <span class="range">(1 - {{ maximumFps }})</span>
            </label>
        </fieldset>

        <p class="memory-used">{{ memoryText }}</p>
         <button type="button" @click="newProject(newName, newWidth, newHeight, newColorMode, newFrames, newLayers, newFPS)">Create</button>
         <button type="button" @click="view='start'">Back</button>
    </div>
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

.width-height
{
  appearance: none;          /* turn off the browser's rounded box */
  margin: 0;
  background: #444455;
  border: 1px solid #999;
  border-radius: 0;
}

.anim-options
{
  display: flex;
  flex-direction: column;   /* stack the labels top to bottom instead of side by side */
  gap: 4px;                 /* space between them */
}

.anim-options label
{
  display: flex;
  justify-content: space-between;  /* text pushed left, input pushed right */
  align-items: center;             /* text centred vertically next to the input */
  gap: 8px;
}

.anim-options input
{
  width: 7ch;          /* room for 3 digits plus the spinner arrows */
  text-align: right;   /* numbers sit at the right edge of the box */
}

</style>