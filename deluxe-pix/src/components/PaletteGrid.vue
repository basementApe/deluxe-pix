<script setup lang="ts">
import { ref, computed } from 'vue';
import
{
  project,
  primaryColorIndex,
  secondaryColorIndex,
  paletteRangeFirst,
  paletteRangeLast,
} from '../editorState';
import { buildMoveMapping, applyPaletteMapping } from '../paletteMapping';
import { recordPaletteMove } from '../history';
import { isTransparent } from '../editorState';

// ---------- Drag-and-drop to move colours ----------

// The block being dragged (one slot, or the whole range), and which of its slots was grabbed
let isDragging = false;
let dragFirstIndex = 0;
let dragLastIndex = 0;
let grabOffset = 0;        // how many slots into the block the grabbed swatch is

// Where the dragged block would start if dropped now (-1 when it can't be dropped), for the highlight
const dropFirstIndex = ref(-1);

// Ticked: pixels follow their colour to its new slot, so the image looks the same.
// Unticked: pixels keep their index and show whatever colour now sits there.
const remapOnMove = ref(true);

function handleSwatchDragStart(index: number, event: DragEvent): void
{
  // Grabbing a swatch inside the range drags the whole range; anywhere else, just that colour
  if (isInRange(index))
  {
    dragFirstIndex = paletteRangeFirst.value;
    dragLastIndex = paletteRangeLast.value;
  }
  else
  {
    dragFirstIndex = index;
    dragLastIndex = index;
  }

  grabOffset = index - dragFirstIndex;
  isDragging = true;

  if (event.dataTransfer !== null)
  {
    event.dataTransfer.effectAllowed = 'move';

    // Firefox only starts a drag if some data is attached, even though we don't read it
    event.dataTransfer.setData('text/plain', String(index));
  }
}

// Where the block would start if the grabbed swatch were dropped on this slot
function getDropFirstIndex(index: number): number
{
  const blockLength = dragLastIndex - dragFirstIndex + 1;
  let newFirstIndex = index - grabOffset;

  // Keep the whole block inside the palette
  if (newFirstIndex < 0)
  {
    newFirstIndex = 0;
  }
  if (newFirstIndex > 256 - blockLength)
  {
    newFirstIndex = 256 - blockLength;
  }

  return newFirstIndex;
}

function handleSwatchDragOver(index: number, event: DragEvent): void
{
  // Something else is being dragged in (a file, for example)
  if (isDragging === false)
  {
    return;
  }

  const newFirstIndex = getDropFirstIndex(index);
  const mapping = buildMoveMapping(dragFirstIndex, dragLastIndex, newFirstIndex, project.value.transparentIndex);

  // Not a possible drop (it would move the transparent slot, or change nothing)
  if (mapping === null)
  {
    dropFirstIndex.value = -1;
    return;
  }

  // Dropping is refused by default. Cancelling dragover means "dropping here is allowed".
  event.preventDefault();

  dropFirstIndex.value = newFirstIndex;
}

function handleSwatchDrop(index: number, event: DragEvent): void
{
  // Stop the browser from doing its own thing with the dropped text (Firefox may search for it)
  event.preventDefault();

  if (isDragging === false)
  {
    return;
  }

  const newFirstIndex = getDropFirstIndex(index);
  const mapping = buildMoveMapping(dragFirstIndex, dragLastIndex, newFirstIndex, project.value.transparentIndex);

  if (mapping !== null)
  {
    applyPaletteMapping(mapping, remapOnMove.value);
    recordPaletteMove(mapping, remapOnMove.value);
  }
}

// Runs on the dragged swatch when the drag ends: after a drop, or when cancelled with Esc
function handleSwatchDragEnd(): void
{
  isDragging = false;
  dropFirstIndex.value = -1;
}

// True for every slot the dragged block would land on
function isInDropTarget(index: number): boolean
{
  if (dropFirstIndex.value === -1)
  {
    return false;
  }

  const blockLength = dragLastIndex - dragFirstIndex + 1;

  return index >= dropFirstIndex.value && index < dropFirstIndex.value + blockLength;
}


// ---------- Selecting colours and ranges ----------

// Plain click: select one colour. Shift-click: select from the primary colour to here.
function handleSwatchClick(index: number, event: MouseEvent): void
{
  if (event.shiftKey)
  {
    extendRange(index);
    return;
  }

  primaryColorIndex.value = index;
  paletteRangeFirst.value = index;
  paletteRangeLast.value = index;
}

function extendRange(index: number): void
{
  // The primary colour is the anchor: the range runs from it to the clicked slot, either way
  const anchor = primaryColorIndex.value;
  const first = Math.min(anchor, index);
  const last = Math.max(anchor, index);

  // The transparent slot can't be part of a range
  const transparentIndex = project.value.transparentIndex;

  if (transparentIndex >= first && transparentIndex <= last)
  {
    return;
  }

  paletteRangeFirst.value = first;
  paletteRangeLast.value = last;
}

// True for every slot in the range, but only when more than one colour is selected
function isInRange(index: number): boolean
{
  if (paletteRangeFirst.value === paletteRangeLast.value)
  {
    return false;
  }

  return index >= paletteRangeFirst.value && index <= paletteRangeLast.value;
}

function isPrimary(index: number): boolean
{
  return primaryColorIndex.value === index;
}

function selectSecondaryColor(index: number): void
{
  secondaryColorIndex.value = index;
}

function isSecondary(index: number): boolean
{
  return secondaryColorIndex.value === index;
}

// ---------- How many rows to show ----------

const showAllSlots = ref(false);

// Every row up to the last colour in use, plus one empty row for new colours.
// "In use" means "not black": unused slots are black.
function countVisibleSlots(): number
{
  if (showAllSlots.value === true)
  {
    return 256;
  }

  const lastUsedSlot = findLastNonBlackSlot();
  const lastUsedRow = Math.floor(lastUsedSlot / 16);

  // Rows count from 0, so +1 for that row itself, and +1 for the empty row below it
  let rowCount = lastUsedRow + 2;

  if (rowCount > 16)
  {
    rowCount = 16;
  }

  return rowCount * 16;
}


function findLastNonBlackSlot():number
{
  for (let last = 255; last > 0; last--)
  {
    if (project.value.palette[last] !== "#000000")
    {
      return last+1;
    }
  }
  return 0;
}

// Re-runs by itself whenever the palette or the Show all box changes
const visibleSlotCount = computed(countVisibleSlots);

</script>

<template>
  <div class="palette-grid-section">
    <div class="palette-grid">
      <button
        v-for="(color, index) in project.palette"
        :key="index"
        v-show="index < visibleSlotCount"
        type="button"
        class="swatch"
        :class="{
          selected: isPrimary(index),
          secondary: isSecondary(index),
          transparent: isTransparent(index),
          'in-range': isInRange(index),
          'drop-target': isInDropTarget(index)
        }"
        :style="{ backgroundColor: color }"
        :aria-label="'Colour ' + index + ': ' + color"
        :aria-pressed="isPrimary(index)"
        :draggable="isTransparent(index) === false"
        @click="handleSwatchClick(index, $event)"
        @contextmenu.prevent="selectSecondaryColor(index)"
        @dragstart="handleSwatchDragStart(index, $event)"
        @dragover="handleSwatchDragOver(index, $event)"
        @drop="handleSwatchDrop(index, $event)"
        @dragend="handleSwatchDragEnd"
      ></button>
    </div>
    <label class="remap-option">
      <input type="checkbox" v-model="remapOnMove" />
      Remap on color move
    </label>
    <label class="remap-option">
      <input type="checkbox" v-model="showAllSlots" />
      Show all
    </label>
  </div>
</template>

<style scoped>
/* 16 columns of 14px swatches, no gaps */
.palette-grid
{
  display: grid;
  grid-template-columns: repeat(16, 14px);
  gap: 0;
}

.swatch
{
  width: 14px;
  height: 14px;
  padding: 0;
  border: none;
  cursor: pointer;
}

/* Primary: two rings drawn inside the swatch, black on the outside, white inside it.
   One of them always shows up, whatever the colour underneath. */
.swatch.selected
{
  box-shadow: inset 0 0 0 1px #ffffff, inset 0 0 0 2px #000000;
}

/* Secondary: the same rings with the colours reversed */
.swatch.secondary
{
  box-shadow: inset 0 0 0 1px #000000, inset 0 0 0 2px #ffffff;
}

/* Checkerboard for the transparent slot */
.transparent
{
  background-image: repeating-conic-gradient(#cccccc 0 25%, #ffffff 0 50%);
  background-size: 8px 8px;
}

/* Slots in the selected range: white bars along the top and bottom edges.
   Side by side, the bars join into lines over and under the whole range. */
.swatch.in-range
{
  box-sizing: border-box;      /* keeps the swatch at its size, with the bars inside it */
  border-bottom: 2px solid #ffffff;
  border-top: 2px solid #ffffff;
}

/* The slots the dragged colours will land in */
.swatch.drop-target
{
  position: relative;          /* needed for z-index to work */
  z-index: 1;                  /* draw the outline above the neighbouring swatches */
  outline: 2px solid #ffffff;
}

.remap-option
{
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-family: monospace;
  font-size: 12px;
}

/* Square, pixel-style checkbox */
.remap-option input[type="checkbox"]
{
  appearance: none;          /* turn off the browser's rounded box */
  width: 16px;
  height: 16px;
  margin: 0;
  background: #444455;
  border: 2px solid #000000;
  border-radius: 0;
  cursor: pointer;
}

/* Ticked: a solid square inside the box instead of a tick mark */
.remap-option input[type="checkbox"]:checked
{
  background: #ff5577;
  box-shadow: inset 0 0 0 1px #dd4433;
}

/* Keyboard focus: square outline, like the sliders */
.remap-option input[type="checkbox"]:focus-visible
{
  outline: 2px solid #ffffff;
  outline-offset: 1px;
}
</style>