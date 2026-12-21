import type { SavedProject } from './model';


// Goes up whenever the Project model changes in a way that old saves need upgrading for
export const currentFormatVersion = 3;

const databaseName = 'pixulhu';
const databaseVersion = 1;       // the database's own layout: which stores exist
const storeName = 'projects';

// Opens (and, the very first time, creates) the database
function openDatabase(): Promise<IDBDatabase>
{
  return new Promise<IDBDatabase>(function openDatabaseExecutor(resolve, reject)
  {
    const request = indexedDB.open(databaseName, databaseVersion);

    // Runs only when the database is new, or when databaseVersion has gone up:
    // the one place where stores can be created
    request.onupgradeneeded = function createStores(): void
    {
      const database = request.result;

      if (database.objectStoreNames.contains(storeName) === false)
      {
        database.createObjectStore(storeName, { keyPath: 'id' });
      }
    };

    request.onsuccess = function openSucceeded(): void
    {
      resolve(request.result);
    };

    request.onerror = function openFailed(): void
    {
      reject(request.error);
    };
  });
}

// For sort(): newer projects (larger savedAt) come first
function compareNewestFirst(first: SavedProject, second: SavedProject): number
{
  return second.savedAt - first.savedAt;
}

// All saved projects, newest first
export async function listSavedProjects(): Promise<SavedProject[]>
{
  const database = await openDatabase();

  try
  {
    const records = await new Promise<SavedProject[]>(function listExecutor(resolve, reject)
    {
      const transaction = database.transaction(storeName, 'readonly');
      const request = transaction.objectStore(storeName).getAll();

      request.onsuccess = function listSucceeded(): void
      {
        resolve(request.result);
      };

      request.onerror = function listFailed(): void
      {
        reject(request.error);
      };
    });

    records.sort(compareNewestFirst);
    return records;
  }
  finally
  {
    // Runs whether reading worked or failed
    database.close();
  }
}

// One saved project by its id, or undefined if there's no record with that id
export async function loadSavedProject(id: string): Promise<SavedProject | undefined>
{
  const database = await openDatabase();

  try
  {
    const record = await new Promise<SavedProject | undefined>(function loadExecutor(resolve, reject)
    {
      const transaction = database.transaction(storeName, 'readonly');
      const request = transaction.objectStore(storeName).get(id);

      request.onsuccess = function loadSucceeded(): void
      {
        // The record, or undefined when no record has this id
        resolve(request.result);
      };

      request.onerror = function loadFailed(): void
      {
        reject(request.error);
      };
    });

    if (record === undefined)
    {
      return undefined;
    }

    // Version 1 was saved before colour modes existed; those projects all worked like Indexed mode
    if (record.formatVersion < 2)
    {
      record.project.colorMode = 'indexed';
      record.formatVersion = 2;
    }
    // Version 2 had no opacity per pixel, and layer opacity went from 0 to 1.
    // Everything drawn back then was solid.
    if (record.formatVersion < 3)
    {
      for (const frame of record.project.frames)
      {
        for (const layer of frame.layers)
        {
          layer.opacity = 100;

          // A new array of the same length as pixels, with 100 in every position
          layer.opacities = new Uint8Array(layer.pixels.length).fill(100);
        }
      }

      record.formatVersion = 3;
    }
    return record;
  }
  finally
  {
    // Runs whether reading worked or failed
    database.close();
  }
}

// Saves a project. A record with the same id is replaced, so saving again updates it.
export async function saveProject(record: SavedProject): Promise<void>
{
  const database = await openDatabase();

  return new Promise<void>(function saveExecutor(resolve, reject)
  {
    const transaction = database.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).put(record);

    // Finished once everything in the transaction has been written
    transaction.oncomplete = function saveFinished(): void
    {
      database.close();
      resolve();
    };

    transaction.onerror = function saveFailed(): void
    {
      database.close();
      reject(transaction.error);
    };
  });
}


// Deletes the saved project with this id. Deleting an id that has no record is not an error.
export async function deleteSavedProject(id: string): Promise<void>
{
  const database = await openDatabase();

  return new Promise<void>(function deleteExecutor(resolve, reject)
  {
    const transaction = database.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).delete(id);

    // Finished once the deletion has been written
    transaction.oncomplete = function deleteFinished(): void
    {
      database.close();
      resolve();
    };

    transaction.onerror = function deleteFailed(): void
    {
      database.close();
      reject(transaction.error);
    };
  });
}
