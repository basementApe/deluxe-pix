import type { Tool } from './tool';
import { pencilTool } from './pencil';
import { eraserTool } from './eraser';
import { eyedropperTool } from './eyedropper';
import { bucketTool } from './bucket';
import { magnifyTool } from './magnify';
import { lineTool } from './line';

// Looks up the tool object for a given name.
// Record<ToolName, Tool> means: an object with one entry per ToolName,
// and each entry is a Tool.
export const tools: Record<ToolName, Tool> =
{
  pencil: pencilTool,
  eraser: eraserTool,
  eyedropper: eyedropperTool,
  rectselect: pencilTool,
  paintbucket: bucketTool,
  magnify: magnifyTool,
  line: lineTool,
};


// Every tool name the editor knows about.
// This is a "union type": a ToolName can only be one of these exact strings,
// so TypeScript will catch typos like 'pencli'.
export type ToolName = 'pencil' | 'eraser' | 'eyedropper' | 'rectselect' | 'paintbucket' | 'magnify' | 'line';
