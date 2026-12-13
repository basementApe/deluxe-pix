import type { Project } from './model';
import
{
  project,
  currentFrameIndex,
  currentLayerIndex,
  primaryColorIndex,
  secondaryColorIndex,
  paletteRangeFirst,
  paletteRangeLast,
  projectLoadCount,
} from './editorState';
import { clearHistory } from './history';

// Replaces the open project and resets everything that belonged to the old one.
// New, Open and (later) GIF import all go through here.
export function loadProject(newProject: Project): void
{
  // Old undo steps point at the old project's layers
  clearHistory();

  currentFrameIndex.value = 0;

  // Start on the top layer of the first frame
  currentLayerIndex.value = newProject.frames[0].layers.length - 1;

  // Slot 0 is transparent, so start on the first two real colours
  primaryColorIndex.value = 1;
  secondaryColorIndex.value = 2;
  paletteRangeFirst.value = 1;
  paletteRangeLast.value = 1;

  project.value = newProject;

  // Tells the canvas a different project was loaded, so it can pick a zoom that fits
  projectLoadCount.value++;
}