<script setup lang="ts">
import { ref, onMounted } from 'vue';

import { loadProject } from '../loadProject';
// Vue fills this with the <dialog> element once it's on the page (ref="dialog" in the template)
const dialog = ref<HTMLDialogElement | null>(null);
import { createNewProject, type PaletteChoice } from '../newProject';

// Which view the dialog shows: the start buttons, or the New form
type StartScreenView = 'start' | 'new';

const view = ref<StartScreenView>('start');

function newProject(name: string, width: number, height: number, colors: PaletteChoice, frameCount: number, layerCount: number, fps: number): void
{
    loadProject(createNewProject(width, height, colors, frameCount, layerCount, fps), null, name);
    closeStartScreen();
}

function closeStartScreen(): void
{
    if (dialog.value === null)
        return;

    dialog.value.close();
}

// The New form's fields, linked to the inputs with v-model
const newName = ref('Untitled');
const newWidth = ref(64);
const newHeight = ref(64);
const newColorCount = ref<PaletteChoice>(16);
const newFrames = ref(1);
const newLayers = ref(1);
const newFPS = ref(12);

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

</script>

<template>
  <dialog ref="dialog" class="start-screen">
    <h1>Pixulhu</h1>

    <div v-if="view === 'start'" class="start-buttons">
        <button type="button" @click="showNewForm">New</button>
        <button type="button" disabled>Open</button>
    </div>

    <div v-else class="new-form">
        <label>
          Project name
          <input class="project-name" type="text" v-model.trim="newName">
        </label>
        <label>
        Width
        <input class="width-height" type="number" min="1" max="2048" v-model.number="newWidth" />
        </label>

        <label>
        Height
        <input class="width-height" type="number" min="1" max="2048" v-model.number="newHeight" />
        </label>

        <fieldset>
            <legend>Color Palette</legend>
            <label><input type="radio" :value="4" v-model="newColorCount" /> 4</label>
            <label><input type="radio" :value="16" v-model="newColorCount" /> 16</label>
            <label><input type="radio" :value="256" v-model="newColorCount" /> 256</label>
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
            <input type="number" v-model.number="newFrames" />
            </label>
            <label>
            Layers per Frame:
            <input type="number" v-model.number="newLayers" />
            </label>
            <label>
            Frames per Second (fps):
            <input type="number" v-model.number="newFPS" />
            </label>
        </fieldset>

         <button type="button" @click="newProject(newName, newWidth, newHeight, newColorCount, newFrames, newLayers, newFPS)">Create</button>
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