import { ref, shallowRef } from 'vue';
import type { Project } from './model';
import type { ToolName } from './tools/tools';
import { createNewProject } from './newProject';

// The project shown before the start screen has been used
export const project = shallowRef<Project>(createNewProject(64, 64, 'free', 1, 1, 12));
// Goes up by one each time a different project is loaded.
// Watched instead of project, because every palette edit triggers project too.
export const projectLoadCount = ref(0);

// Bumped after every pixel change so the canvas knows to redraw
export const version = ref(0);

// The saved record the open project belongs to, or null if it has never been saved
export const currentProjectId = ref<string | null>(null);

// Used when saving, and shown in the recent list
export const currentProjectName = ref('Untitled');

// Displays whether or not the save succeeded
export const saveStatusText = ref('');

export const currentFrameIndex = ref(0);
export const currentLayerIndex = ref(0);
export const primaryColorIndex = ref(6);
export const secondaryColorIndex = ref(2);
export const zoom = ref(1);               // set to fit the image when the canvas appears

// Which tool a brush size belongs to
export type BrushTool = 'pencil' | 'eraser';

// Width and height of each tool's brush, in image pixels
export const pencilSize = ref(1);         // 1 = default size
export const eraserSize = ref(1);
// How solid the pencil paints: 1 to 100, 100 = solid
export const pencilOpacity = ref(100);
// -"- bucket
export const bucketOpacity = ref(100);
// FreeColor: true = mixes may add new colours, false = only colours the image already uses
export const addNewColors = ref(true);

export const brushMinSize = 1;
export const brushMaxSize = 64;

// Which tool an opacity belongs to
export type OpacityTool = 'pencil' | 'bucket';

export const opacityMin = 1;
export const opacityMax = 100;

export function setToolOpacity(tool: OpacityTool, newOpacity: number): void
{
  // Whole numbers only, because the layers store opacity in a Uint8Array
  const opacity = Math.round(Math.max(opacityMin, Math.min(newOpacity, opacityMax)));

  if (tool === 'pencil')
  {
    pencilOpacity.value = opacity;
  }
  else
  {
    bucketOpacity.value = opacity;
  }
}

export function setBrushSize(tool:BrushTool, newSize: number):void
{
  if (tool === 'pencil')
    pencilSize.value = Math.round(Math.max(brushMinSize, Math.min(newSize, brushMaxSize)));
  else if (tool === 'eraser')
    eraserSize.value = Math.round(Math.max(brushMinSize, Math.min(newSize, brushMaxSize)));
}

// Call this after changing pixel data
export function requestRedraw()
{
  version.value++;
}

export const activeToolName = ref<ToolName>('pencil');

// The image pixel under the pointer, or null when the pointer isn't over the canvas
export const pointerPosition = ref<{ x: number; y: number } | null>(null);


// The selected palette range: its first and last slot (inclusive).
// The same slot twice means a single colour, which is the normal case.
// Both start at the same slot as primaryColorIndex.
export const paletteRangeFirst = ref(6);
export const paletteRangeLast = ref(6);


// Which of the two selected colors something is about
export type ColorButton = 'primary' | 'secondary';

// The palette slot of the primary or secondary colour
export function getSelectedSlot(button: ColorButton): number
{
  if (button === 'primary')
  {
    return primaryColorIndex.value;
  }

  return secondaryColorIndex.value;
}

// Selects a palette slot as the primary or secondary colour
export function setSelectedSlot(button: ColorButton, slot: number): void
{
  if (button === 'primary')
  {
    primaryColorIndex.value = slot;
  }
  else
  {
    secondaryColorIndex.value = slot;
  }
}

// True for the palette slot that stands for transparency
export function isTransparent(index: number): boolean
{
  return index === project.value.transparentIndex;
}

// True when the layer being edited is hidden. Tools that change pixels are blocked then
export function isCurrentLayerHidden(): boolean
{
  const frame = project.value.frames[currentFrameIndex.value];
  const layer = frame.layers[currentLayerIndex.value];

  return layer.visible === false;
}

// Bumped each time something asks for the New dialog (File → New now, a shortcut later).
// NewProjectDialog.vue watches it. A counter instead of true/false, so asking twice in a row still counts as a change.
export const newProjectDialogRequestCount = ref(0);
// Same but for opening
export const openProjectDialogRequestCount = ref(0);
// Same but for saving as
export const saveAsDialogRequestCount = ref(0);

// The one way to open the New dialog from anywhere in the app
export function requestNewProjectDialog(): void
{
  newProjectDialogRequestCount.value = newProjectDialogRequestCount.value + 1;
}

// -"-
export function requestOpenProjectDialog(): void
{
  openProjectDialogRequestCount.value = openProjectDialogRequestCount.value + 1;
}

// -"-
export function requestSaveAsDialog(): void
{
  saveAsDialogRequestCount.value = saveAsDialogRequestCount.value + 1;
}


export const layerSettingsDialogRequestCount = ref(0);
export function requestLayerSettingsDialog():void
{
  layerSettingsDialogRequestCount.value++;
}

