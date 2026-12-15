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


// Stops the browser's right-click menu. Added at the start of a drag;
// removes itself once it has blocked one menu.
function blockContextMenu(event: MouseEvent): void
{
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
  <div
    ref="track"
    class="pixel-slider"
    :class="{ disabled: disabled }"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    @pointercancel="handlePointerCancel"
  >
    <div class="track-bar"></div>
    <div class="thumb" :style="getThumbStyle()"></div>
  </div>
</template>

<style scoped>
.pixel-slider
{
  position: relative;      /* the bar and thumb are positioned inside this box */
  width: 156px;
  height: 14px;
  cursor: pointer;
  touch-action: none;      /* stop touch and pen input from scrolling the panel while dragging */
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
