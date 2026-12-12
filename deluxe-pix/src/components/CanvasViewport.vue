<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue';
import { project, version, currentFrameIndex, zoom, pointerPosition } from '../editorState';
import { drawFrame } from '../render/renderer';
import { activeToolName, currentLayerIndex } from '../editorState';
import { tools } from '../tools/tools';
import { beginStroke, endStroke } from '../history';

// Vue fills this ref with the <canvas> element once it's on the page
// (it's linked by ref="canvas" in the template). Until then it holds null.
const canvas = ref<HTMLCanvasElement | null>(null);

const viewport = ref<HTMLDivElement | null>(null);

const minimumZoom = 1;
const maximumZoom = 32;

// Middle-button panning
let isPanning = false;
let panStartMouseX = 0;
let panStartMouseY = 0;
let panStartScrollLeft = 0;
let panStartScrollTop = 0;

// The 2D drawing context: the object with the actual drawing methods
let context: CanvasRenderingContext2D | null = null;


function getActiveTool()
{
  return tools[activeToolName.value];
}

// ---------- Drawing ----------

function render()
{
  if (context === null)
  {
    return;
  }

  const frame = project.value.frames[currentFrameIndex.value];
  drawFrame(context, project.value, frame);
}

// Changing the canvas's width or height clears it, and Vue applies such changes
// to the page slightly later. nextTick() waits until Vue has done that, so we
// never draw onto a canvas that's about to be wiped.
async function renderAfterPageUpdate()
{
  await nextTick();
  render();
}

// onMounted runs once, right after the component appears on the page.
// That's the first moment the <canvas> element exists.
function setUpCanvas()
{
  if (canvas.value === null)
  {
    return;
  }

  context = canvas.value.getContext('2d');
  render();
}

onMounted(setUpCanvas);

// Whenever any of these refs changes, Vue calls renderAfterPageUpdate.
// version:           pixels were edited
// currentFrameIndex: the user switched frames
// project:           a whole new project was loaded (possibly a different size)
watch([version, currentFrameIndex, project], renderAfterPageUpdate);


// ---------- Size on screen ----------

// The canvas's real size is the image size (for example 32×32).
// CSS stretches it by the zoom factor so it's big enough to see and draw on.
function getDisplaySize()
{
  const displaySize =
  {
    width: project.value.width * zoom.value + 'px',
    height: project.value.height * zoom.value + 'px',
  };

  return displaySize;
}

// ---------- Zooming -------------

// Changes the zoom while keeping the image pixel under (screenX, screenY) in place
async function zoomAt(requestedZoom: number, screenX: number, screenY: number): Promise<void>
{
  if (canvas.value === null || viewport.value === null)
  {
    return;
  }

  let zoomStep = requestedZoom - zoom.value;

  // double zoom factor at 1000%+ scale, quadruple at 2000%+ scale
  if (zoom.value > 20 - zoomStep)
  {
    zoomStep *= 4;
  }
  else if (zoom.value > 10 - zoomStep)
  {
    zoomStep *= 2;
  }

  // Keep the zoom within its limits
  let newZoom = zoom.value + zoomStep;

  if (newZoom < minimumZoom)
  {
    newZoom = minimumZoom;
  }
  if (newZoom > maximumZoom)
  {
    newZoom = maximumZoom;
  }

  if (newZoom === zoom.value)
  {
    return; // already at the limit, nothing to do
  }

  // 1. Which image position is under the mouse right now?
  //    No Math.floor here: we want the exact spot, including part of a pixel.
  const boundsBefore = canvas.value.getBoundingClientRect();
  const imageX = (screenX - boundsBefore.left) / zoom.value;
  const imageY = (screenY - boundsBefore.top) / zoom.value;

  // 2. Change the zoom, and wait until Vue has resized the canvas
  zoom.value = newZoom;
  await nextTick();

  // 3. Where on screen has that image position ended up?
  const boundsAfter = canvas.value.getBoundingClientRect();
  const newScreenX = boundsAfter.left + imageX * newZoom;
  const newScreenY = boundsAfter.top + imageY * newZoom;

  // Scroll by the difference, so it's back under the mouse
  viewport.value.scrollLeft = viewport.value.scrollLeft + (newScreenX - screenX);
  viewport.value.scrollTop = viewport.value.scrollTop + (newScreenY - screenY);
}

function handleWheel(event: WheelEvent): void
{
  // Stop the browser from zooming the whole page
  event.preventDefault();

  // Wheel up (negative deltaY) zooms in, wheel down zooms out
  if (event.deltaY < 0)
  {
    zoomAt(zoom.value + 1, event.clientX, event.clientY);
  }
  else if (event.deltaY > 0)
  {
    zoomAt(zoom.value - 1, event.clientX, event.clientY);
  }
}

// ---------- Mouse / pen input ----------

// Converts a position on the screen to a pixel position in the image
function toImagePosition(event: PointerEvent)
{
  if (canvas.value === null)
  {
    return null;
  }

  // Where the canvas currently sits on the screen
  const bounds = canvas.value.getBoundingClientRect();

  // Distance from the canvas's top-left corner, in screen pixels
  const screenX = event.clientX - bounds.left;
  const screenY = event.clientY - bounds.top;

  // Divide by zoom to get image pixels, then round down to a whole pixel
  const imageX = Math.floor(screenX / zoom.value);
  const imageY = Math.floor(screenY / zoom.value);

  const position =
  {
    x: imageX,
    y: imageY,
  };

  return position;
}

function trackPointer(event: PointerEvent): void
{
  pointerPosition.value = toImagePosition(event);
}

function clearPointerPosition(): void
{
  pointerPosition.value = null;
}


function handlePointerDown(event: PointerEvent)
{
  if (activeToolName.value == 'magnify')
  {
    if (event.button === 0)
    {
      zoomAt(zoom.value + 1, event.clientX, event.clientY);
      return;
    }
    else if (event.button === 2)
    {
      zoomAt(zoom.value - 1, event.clientX, event.clientY);
      return;
    }
  }

  // Middle button (1): start panning instead of using a tool
  if (event.button === 1)
  {
    if (canvas.value === null || viewport.value === null)
    {
      return;
    }

    // Stop the browser's own middle-click behaviour (auto-scroll)
    event.preventDefault();

    canvas.value.setPointerCapture(event.pointerId);

    isPanning = true;
    panStartMouseX = event.clientX;
    panStartMouseY = event.clientY;
    panStartScrollLeft = viewport.value.scrollLeft;
    panStartScrollTop = viewport.value.scrollTop;
    return;
  }

  // 0 is the left mouse button (or a pen tip / finger)
  if (event.button !== 0 && event.button !== 2)
  {
    return;
  }

  const position = toImagePosition(event);

  if (position === null || canvas.value === null)
  {
    return;
  }

  // Keep sending pointer events to the canvas until the button is released,
  // even if the pointer leaves the canvas
  canvas.value.setPointerCapture(event.pointerId);

  const button = event.button == 2 ? 'secondary' : 'primary';

  const frame = project.value.frames[currentFrameIndex.value];
  const layer = frame.layers[currentLayerIndex.value];
  beginStroke(layer);

  getActiveTool().onPointerDown(position.x, position.y, button);
}

function handlePointerMove(event: PointerEvent)
{
  if (isPanning)
  {
    if (viewport.value === null)
    {
      return;
    }

    // Moving the mouse right drags the image right, which means scrolling left
    viewport.value.scrollLeft = panStartScrollLeft - (event.clientX - panStartMouseX);
    viewport.value.scrollTop = panStartScrollTop - (event.clientY - panStartMouseY);
    return;
  }

  const position = toImagePosition(event);

  if (position === null)
  {
    return;
  }

  getActiveTool().onPointerMove(position.x, position.y);
}

function handlePointerUp()
{
  if (isPanning)
  {
    isPanning = false;
    return;
  }

  getActiveTool().onPointerUp();
  endStroke();
}
</script>

<template>
  <div 
    ref="viewport"
    class="viewport"
    @wheel="handleWheel"
    @pointermove="trackPointer"
    @pointerleave="clearPointerPosition">
    <canvas
      ref="canvas"
      :width="project.width"
      :height="project.height"
      :style="getDisplaySize()"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerUp"
      @lostpointercapture="handlePointerUp"
      @contextmenu.prevent
    />
  </div>
</template>

<style scoped>
.viewport
{
  display: grid;
  overflow: auto;
  height: 100%;
}

canvas
{
  margin: auto;
  /* Keep pixels sharp when stretched, instead of blurry */
  image-rendering: pixelated;

  /* Stop pen and touch input from scrolling the page while drawing */
  touch-action: none;

  /* Checkerboard behind the image, so transparent areas are visible */
  background: repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 16px 16px;
}
</style>