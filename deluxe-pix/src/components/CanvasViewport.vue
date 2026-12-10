<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue';
import { project, version, currentFrameIndex, zoom } from '../editorState';
import { drawFrame } from '../render/renderer';
import { activeToolName, currentLayerIndex } from '../editorState';
import { tools } from '../tools/tools';
import { beginStroke, endStroke } from '../history';

// Vue fills this ref with the <canvas> element once it's on the page
// (it's linked by ref="canvas" in the template). Until then it holds null.
const canvas = ref<HTMLCanvasElement | null>(null);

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

function handlePointerDown(event: PointerEvent)
{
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
  const position = toImagePosition(event);

  if (position === null)
  {
    return;
  }

  getActiveTool().onPointerMove(position.x, position.y);
}

function handlePointerUp()
{
  getActiveTool().onPointerUp();
  endStroke();
}
</script>

<template>
  <div class="viewport">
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
      @contextmenu.prevent="handlePointerDown"
    />
  </div>
</template>

<style scoped>
.viewport
{
  display: grid;
  place-items: center;
  overflow: auto;
  height: 100%;
}

canvas
{
  /* Keep pixels sharp when stretched, instead of blurry */
  image-rendering: pixelated;

  /* Stop pen and touch input from scrolling the page while drawing */
  touch-action: none;

  /* Checkerboard behind the image, so transparent areas are visible */
  background: repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 16px 16px;
}
</style>