import { project, currentProjectId, currentProjectName } from './editorState';
import { saveProject, currentFormatVersion } from './storage';
import type { SavedProject } from './model';

// Saves the open project. The first save gives it an id; later saves overwrite that same record.
export async function saveCurrentProject(): Promise<void>
{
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

  await saveProject(record);
}
