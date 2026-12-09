import type { Tool } from './tool';
import type { ToolName } from '../editorState';
import { pencilTool } from './pencil';
import { eraserTool } from './eraser';
import { eyedropperTool } from './eyedropper';

// Looks up the tool object for a given name.
// Record<ToolName, Tool> means: an object with one entry per ToolName,
// and each entry is a Tool.
export const tools: Record<ToolName, Tool> =
{
  pencil: pencilTool,
  eraser: eraserTool,     // placeholder until you write the eraser
  eyedropper: eyedropperTool, // placeholder until you write the eyedropper
  rectselect: pencilTool,
  paintbucket: pencilTool,
};
