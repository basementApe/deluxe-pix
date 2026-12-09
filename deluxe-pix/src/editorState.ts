import { ref, shallowRef } from 'vue';
import type { Project } from './model';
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
export const transparentIndex = ref(4);
export const zoom = ref(12);

// Call this after changing pixel data
export function requestRedraw()
{
  version.value++;
}

// Every tool name the editor knows about.
// This is a "union type": a ToolName can only be one of these exact strings,
// so TypeScript will catch typos like 'pencli'.
export type ToolName = 'pencil' | 'eraser' | 'eyedropper' | 'rectselect' | 'paintbucket';

export const activeToolName = ref<ToolName>('pencil');