import { ref, shallowRef } from 'vue';
import type { Project } from './model';
import type { ToolName } from './tools/tools';
import { createTestProject } from './testProject';

// A ref is a box Vue watches. You read and write what's inside through .value.
// shallowRef only reacts when the whole project is replaced, not when pixels
// inside it change. That keeps Vue from slowing down on large pixel arrays.
export const project = shallowRef<Project>(createTestProject());

// Bumped after every pixel change so the canvas knows to redraw
export const version = ref(0);

export const currentFrameIndex = ref(0);
export const currentLayerIndex = ref(1);  // "Layer 1", above the background
export const primaryColorIndex = ref(2);  // the green
export const secondaryColorIndex = ref(3);  // alternative color
export const zoom = ref(12);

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
export const paletteRangeFirst = ref(2);
export const paletteRangeLast = ref(2);

