<script setup lang="ts">
import { ref } from 'vue';

// Props: what the parent passes in. The slider reads them but never changes them.
interface SliderProps
{
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  thumbColor: string;
  label: string;        // for the arrow buttons' names, like "Decrease Red"
  wraps?: boolean;      // true: stepping past one end comes round to the other (for hue)
}

const props = defineProps<SliderProps>();

// Emits: what the slider can tell its parent.
// Each line is an event name and the values sent along with it.
interface SliderEvents
{
  input: [value: number];   // while dragging: the value the user wants
  change: [];               // when the drag ends
  cancel: [];               // right button pressed during a drag: undo the whole drag
}

const emit = defineEmits<SliderEvents>();

// Must match the thumb's width in the CSS below
const thumbSize = 12;

// The slider's outer <div>, filled in by Vue (ref="track" in the template)
const track = ref<HTMLDivElement | null>(null);

let isDragging = false;
let activePointerId = 0;   // the pointer doing the current drag, for releasing its capture
let lastPointerType = '';  // 'mouse', 'pen' or 'touch': what started the current hold or drag

// ---------- Arrow buttons: press, or hold to repeat ----------

let isStepping = false;
let stepDirection = 0;        // -1 or +1
let repeatDelayTimer = 0;
let repeatTimer = 0;

// The value one step on from the current one, wrapping round or stopping at the ends
function getSteppedValue(direction: number): number
{
  let value = props.value + direction;

  if (props.wraps === true)
  {
    if (value > props.max)
    {
      value = props.min;
    }
    if (value < props.min)
    {
      value = props.max;
    }
  }
  else
  {
    if (value > props.max)
    {
      value = props.max;
    }
    if (value < props.min)
    {
      value = props.min;
    }
  }

  return value;
}

function doStep(): void
{
  const value = getSteppedValue(stepDirection);

  // At an end, without wrapping, nothing changes: don't tell the parent
  if (value !== props.value)
  {
    emit('input', value);
  }
}

function startRepeating(): void
{
  repeatTimer = window.setInterval(doStep, 50);
}

function stopTimers(): void
{
  window.clearTimeout(repeatDelayTimer);
  window.clearInterval(repeatTimer);
}

// Mouse or pen pressed on an arrow
function handleStepDown(direction: number, event: PointerEvent): void
{
  if (props.disabled || event.button !== 0)
  {
    return;
  }

  isStepping = true;
  lastPointerType = event.pointerType;    // register last input type (was it a touch?)
  stepDirection = direction;
  window.addEventListener('contextmenu', blockContextMenu);

  // One step straight away, then repeat if still held after a pause
  doStep();
  repeatDelayTimer = window.setTimeout(startRepeating, 400);
}

// Right button pressed while the left still holds an arrow: cancel the whole hold
function handleStepMove(event: PointerEvent): void
{
  if (isStepping && event.buttons === 3)
  {
    cancelStepping();
  }
}

// Released, or moved off the arrow: keep the result
function handleStepUp(): void
{
  if (isStepping === false)
  {
    return;
  }

  isStepping = false;
  stopTimers();
  window.removeEventListener('contextmenu', blockContextMenu);
  emit('change');
}

// Right-clicked or interrupted: throw the result away
function cancelStepping(): void
{
  if (isStepping === false)
  {
    return;
  }

  isStepping = false;
  stopTimers();

  // The menu blocker stays on until the right-click's menu event has been caught
  emit('cancel');
}

// Enter or Space on a focused arrow (event.detail is 0 for keyboard clicks)
function handleStepClick(direction: number, event: MouseEvent): void
{
  if (event.detail !== 0)
  {
    return;
  }

  stepDirection = direction;
  doStep();
  emit('change');
}


// Stops the browser's right-click menu. Added at the start of a drag;
// removes itself once it has blocked one menu.
function blockContextMenu(event: MouseEvent): void
{
  // On a touch screen, holding a finger down fires this event too. That's a long press,
  // not a right-click: block the phone's menu, but keep the hold or drag going.
  if (lastPointerType === 'touch')
  {
    event.preventDefault();
    return;
  }

  if (isStepping)
  {
    cancelStepping();
  }

  event.preventDefault();
  window.removeEventListener('contextmenu', blockContextMenu);

  // The menu event can arrive before the chord pointermove: cancel from here too
  if (isDragging)
  {
    cancelDrag();
  }
}

// The browser interrupted the drag: treat it as cancelled, not finished
function handlePointerCancel(): void
{
  if (isDragging === false)
  {
    return;
  }

  // The menu blocker stays on: a right-click may have caused this, and its menu may still be coming
  cancelDrag();
}


// Turns the pointer's position into a slider value
function getValueAtPointer(event: PointerEvent): number
{
  if (track.value === null)
  {
    return props.value;
  }

  const bounds = track.value.getBoundingClientRect();

  // The thumb's centre travels from half a thumb in from the left edge
  // to half a thumb in from the right edge. 0 = far left, 1 = far right.
  let fraction = (event.clientX - bounds.left - thumbSize / 2) / (bounds.width - thumbSize);

  if (fraction < 0)
  {
    fraction = 0;
  }
  if (fraction > 1)
  {
    fraction = 1;
  }

  return Math.round(props.min + fraction * (props.max - props.min));
}

// Ends the drag without keeping its result: for a right-click, or when the browser interrupts it
function cancelDrag(): void
{
  isDragging = false;

  if (track.value !== null && track.value.hasPointerCapture(activePointerId))
  {
    track.value.releasePointerCapture(activePointerId);
  }

  emit('cancel');
}


function handlePointerDown(event: PointerEvent): void
{
  if (props.disabled || event.button !== 0 || track.value === null)
  {
    return;
  }

  // Keep receiving pointer events until release, even off the slider (as on the canvas)
  track.value.setPointerCapture(event.pointerId);
  isDragging = true;
  lastPointerType = event.pointerType;
  activePointerId = event.pointerId;

  // A right-click during this drag cancels it, so its menu must not appear
  window.addEventListener('contextmenu', blockContextMenu);

  // Clicking anywhere on the track jumps straight there
  emit('input', getValueAtPointer(event));
}

function handlePointerMove(event: PointerEvent): void
{
  if (isDragging === false)
  {
    return;
  }

    // Right button pressed while the left is still held: cancel.
  // event.buttons adds up the held buttons (left = 1, right = 2), so 3 means both.
  if (event.buttons === 3)
  {
    cancelDrag();
    return;
  }

  const value = getValueAtPointer(event);

  // Only tell the parent when the value actually changes
  if (value !== props.value)
  {
    emit('input', value);
  }
}

function handlePointerUp(): void
{
  if (isDragging === false)
  {
    return;
  }

  isDragging = false;

  // The drag ended normally, with no right-click, so the menu blocker isn't needed any more
  window.removeEventListener('contextmenu', blockContextMenu);
  
  emit('change');
}

// Places the thumb: the same 0–1 fraction as above, but from the value instead of the pointer
function getThumbStyle()
{
  const fraction = (props.value - props.min) / (props.max - props.min);

  const style =
  {
    left: 'calc((100% - ' + thumbSize + 'px) * ' + fraction + ')',
    backgroundColor: props.thumbColor,
  };

  return style;
}
</script>

<template>
  <div class="pixel-slider" :class="{ disabled: disabled }">
    <button
      type="button"
      class="step-button"
      :aria-label="'Decrease ' + label"
      :disabled="disabled"
      @pointerdown="handleStepDown(-1, $event)"
      @pointermove="handleStepMove"
      @pointerup="handleStepUp"
      @pointerleave="handleStepUp"
      @pointercancel="cancelStepping"
      @click="handleStepClick(-1, $event)"
    >&lt;</button>

    <div
      ref="track"
      class="track"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerCancel"
    >
      <div class="track-bar"></div>
      <div class="thumb" :style="getThumbStyle()"></div>
    </div>

    <button
      type="button"
      class="step-button"
      :aria-label="'Increase ' + label"
      :disabled="disabled"
      @pointerdown="handleStepDown(1, $event)"
      @pointermove="handleStepMove"
      @pointerup="handleStepUp"
      @pointerleave="handleStepUp"
      @pointercancel="cancelStepping"
      @click="handleStepClick(1, $event)"
    >&gt;</button>
  </div>
</template>

<style scoped>
/* The whole component: arrow, track, arrow in a row */
.pixel-slider
{
  display: flex;
  align-items: center;
  gap: 2px;
}

/* The track: the area you click and drag in. The bar and thumb are placed inside it. */
.track
{
  position: relative;      /* the bar and thumb are positioned inside this box */
  width: 156px;            /* your earlier width */
  height: 20px;            /* tall enough for your 18px thumb */
  cursor: pointer;
  touch-action: none;      /* stop touch and pen input from scrolling the panel while dragging */
}

/* The arrow buttons on touch screens */
.step-button
{
  touch-action: none;           /* a finger here never scrolls or zooms, so the browser won't cancel the hold */
  user-select: none;            /* a long press doesn't select the < or > character */
  -webkit-user-select: none;    /* the same, for Safari */
  -webkit-touch-callout: none;  /* no long-press popup on iPhone */
}

.track-bar
{
  position: absolute;
  left: 0;
  right: 0;
  top: 2px;
  height: 10px;
  box-sizing: border-box;
  background: #2a2a33;
  border: 2px solid #000000;
}

.thumb
{
  position: absolute;
  top: 1px;
  width: 12px;             /* must match thumbSize in the script */
  height: 18px;
  box-sizing: border-box;
  border: 2px solid #000000;
}

.pixel-slider.disabled
{
  cursor: default;
  opacity: 0.4;
}
</style>
