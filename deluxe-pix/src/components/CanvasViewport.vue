<script setup lang="ts">
import { ref, onMounted, watch, nextTick, computed } from 'vue';
import { project, version, currentFrameIndex, zoom, pointerPosition, projectLoadCount } from '../editorState';
import { drawFrame } from '../render/renderer';
import { activeToolName, currentLayerIndex, isCurrentLayerHidden, pencilSize, eraserSize } from '../editorState';
import { tools } from '../tools/tools';
import { beginStroke, endStroke } from '../history';

// Vue fills this ref with the <canvas> element once it's on the page
// (it's linked by ref="canvas" in the template). Until then it holds null.
const canvas = ref<HTMLCanvasElement | null>(null);

const viewport = ref<HTMLDivElement | null>(null);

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

// Layers
function isPaintingBlocked():boolean
{
  return (isCurrentLayerHidden() && activeToolName.value !== 'magnify' && activeToolName.value !== 'eyedropper')
}

// ---------- Checkerboard ----------

// How many image pixels wide each checkerboard square is
const checkerSquareInImagePixels = 2;

// One tile holds 2×2 squares, so it's twice the square size, stretched by the zoom
function getCheckerTileSize(): string
{
  const tileSize = checkerSquareInImagePixels * 2 * zoom.value;
  return tileSize + 'px';
}

const checkerTileSize = computed(getCheckerTileSize);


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
  zoomToFit();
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

// The zoom levels the wheel and the magnify tool step through
const zoomLevels = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 24, 28, 32];

// Picks the largest zoom level at which the whole image fits in the viewport
function zoomToFit(): void
{
  if (viewport.value === null)
  {
    return;
  }

  const availableWidth = viewport.value.clientWidth;
  const availableHeight = viewport.value.clientHeight;

  // Even if nothing fits, never go below the smallest level
  let bestZoom = zoomLevels[0];

  for (const level of zoomLevels)
  {
    const fitsWidth = project.value.width * level <= availableWidth;
    const fitsHeight = project.value.height * level <= availableHeight;

    if (fitsWidth && fitsHeight)
    {
      bestZoom = level;
    }
  }

  zoom.value = bestZoom;
}

watch(projectLoadCount, zoomToFit);

// Changes the zoom while keeping the image pixel under (screenX, screenY) in place
async function zoomAt(direction: number, screenX: number, screenY: number): Promise<void>
{
  if (canvas.value === null || viewport.value === null)
  {
    return;
  }

  let newZoom = zoom.value;

  if (direction > 0)
  {
    // The first level bigger than the current zoom
    for (const level of zoomLevels)
    {
      if (level > zoom.value)
      {
        newZoom = level;
        break;
      }
    }
  }
  else
  {
    // The last level smaller than the current zoom
    for (const level of zoomLevels)
    {
      if (level < zoom.value)
      {
        newZoom = level;
      }
    }
  }

  // Already at the end of the list
  if (newZoom === zoom.value)
  {
    return;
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
    zoomAt(1, event.clientX, event.clientY);
  }
  else if (event.deltaY > 0)
  {
    zoomAt(-1, event.clientX, event.clientY);
  }
}


// ---------- Brush outline ----------

// How many pixels wide the active tool's outline is
function getOutlineSize(): number | null
{
  if (activeToolName.value === 'magnify')
    return null;
  else if (activeToolName.value === 'pencil')
    return pencilSize.value;
  else if (activeToolName.value === 'eraser')
    return eraserSize.value;
  return 1;
}

// The square the tool would affect, in image pixels, or null when nothing should show
function getBrushOutline()
{
  const position = pointerPosition.value;

  if (position === null)
  {
    return null;
  }

  // A stroke can't start outside the image, so don't show an outline there
  if (position.x < 0 || position.y < 0 || position.x >= project.value.width || position.y >= project.value.height)
  {
    return null;
  }

  if (isPaintingBlocked())
    return null;

  const size = getOutlineSize();
  // no outline (magnify)
  if (size === null)
    return null;

  // Must match the offset in paintBrush, or the outline shows the wrong pixels
  const offset = Math.floor(size / 2);

  const outline =
  {
    x: position.x - offset,
    y: position.y - offset,
    size: size,
  };

  return outline;
}

const brushOutline = computed(getBrushOutline);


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
      zoomAt(1, event.clientX, event.clientY);
      return;
    }
    else if (event.button === 2)
    {
      zoomAt(-1, event.clientX, event.clientY);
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

  if (isPaintingBlocked())
    return;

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
    <div class="canvas-area">
      <canvas
        ref="canvas"
        :width="project.width"
        :height="project.height"
        :style="getDisplaySize()"
        :class="{ blocked: isPaintingBlocked() }"
        @pointerdown="handlePointerDown"
        @pointermove="handlePointerMove"
        @pointerup="handlePointerUp"
        @pointercancel="handlePointerUp"
        @lostpointercapture="handlePointerUp"
        @contextmenu.prevent
      />

      <svg
        v-if="brushOutline !== null"
        class="brush-outline"
        :viewBox="'0 0 ' + project.width + ' ' + project.height"
      >
        <rect class="outline-dark" :x="brushOutline.x" :y="brushOutline.y" :width="brushOutline.size" :height="brushOutline.size" />
        <rect class="outline-light" :x="brushOutline.x" :y="brushOutline.y" :width="brushOutline.size" :height="brushOutline.size" />
      </svg>
    </div>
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
  display: block;      /* removes the small gap browsers leave under a canvas */
  cursor: crosshair;
  /* Keep pixels sharp when stretched, instead of blurry */
  image-rendering: pixelated;

  /* Stop pen and touch input from scrolling the page while drawing */
  touch-action: none;

  /* Checkerboard behind the image, so transparent areas are visible */
  background: repeating-conic-gradient(#888 0 25%, #aaa 0 50%) 0 0 / v-bind(checkerTileSize) v-bind(checkerTileSize);
}

/* The selected layer is hidden, so painting does nothing */
canvas.blocked
{
  cursor: not-allowed;       /* the "forbidden" symbol */
}

/* Same size as the canvas, and what the outline is positioned against */
.canvas-area
{
  position: relative;
  margin: auto;
}

.brush-outline
{
  /* Lies exactly on top of the canvas */
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;

  /* Let the outline stick out past the image edge */
  overflow: visible;

  /* Clicks go through to the canvas */
  pointer-events: none;
}

.brush-outline rect
{
  fill: none;
  stroke-width: 1px;

  /* Keep the line 1 screen pixel thick at every zoom, without anti-aliasing */
  vector-effect: non-scaling-stroke;
  shape-rendering: crispEdges;
}

/* White dashes over a black line, so it's visible on any colour */
.outline-dark
{
  stroke: #000000;
}

.outline-light
{
  stroke: #ffffff;
  stroke-dasharray: 4px 4px;
}

</style>