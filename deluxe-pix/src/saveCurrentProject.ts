import { project, currentProjectId, currentProjectName, saveStatusText } from './editorState';
import { saveProject, currentFormatVersion } from './storage';
import type { SavedProject } from './model';

// How long "Saved" stays in the status bar
const savedMessageDurationMS = 3000;

// The id of the timer that will clear "Saved", or null when no timer is waiting
let clearMessageTimerId: number | null = null;

// Called by the timer: removes the "Saved" message
function clearSaveStatus(): void
{
  saveStatusText.value = '';
  clearMessageTimerId = null;
}

// Saves the open project. The first save gives it an id; later saves overwrite that same record.
// Shows "Saved" or "Couldn't save" in the status bar.
export async function saveCurrentProject(): Promise<void>
{
  // A timer from an earlier save must not clear the message from this one
  if (clearMessageTimerId !== null)
  {
    window.clearTimeout(clearMessageTimerId);
    clearMessageTimerId = null;
  }

  if (currentProjectId.value === null)
  {
    currentProjectId.value = crypto.randomUUID();
  }

  const record: SavedProject =
  {
    id: currentProjectId.value,
    name: currentProjectName.value,
    savedAt: Date.now(),
    formatVersion: currentFormatVersion,
    project: project.value,
  };

  try
  {
    await saveProject(record);

    // Only reached if saveProject didn't reject
    saveStatusText.value = 'Saved';
    clearMessageTimerId = window.setTimeout(clearSaveStatus, savedMessageDurationMS);
  }
  catch (error)
  {
    // The message stays until the next save attempt
    saveStatusText.value = "Couldn't save";
    console.error('Saving failed:', error);
  }
}


// Saves the open project as a new record under a new name. The record it came from stays as it was,
// and from now on Save (Ctrl+S) overwrites the new one.
export async function saveCurrentProjectAs(name: string): Promise<void>
{
  let projectName = name;

  if (projectName === '')
  {
    projectName = 'Untitled';
  }

  currentProjectName.value = projectName;

  // Without an id, saveCurrentProject() makes a new record instead of overwriting the old one
  currentProjectId.value = null;

  await saveCurrentProject();
}