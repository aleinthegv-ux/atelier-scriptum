import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  Character,
  DailyStat,
  Doc,
  Note,
  Place,
  Project,
  Settings,
  Snapshot,
  Sprint,
  TimelineEvent,
} from '../types';

export interface AtelierSchema extends DBSchema {
  projects: {
    key: string;
    value: Project;
  };
  docs: {
    key: string;
    value: Doc;
    indexes: { projectId: string };
  };
  characters: {
    key: string;
    value: Character;
    indexes: { projectId: string };
  };
  places: {
    key: string;
    value: Place;
    indexes: { projectId: string };
  };
  events: {
    key: string;
    value: TimelineEvent;
    indexes: { projectId: string };
  };
  notes: {
    key: string;
    value: Note;
    indexes: { projectId: string };
  };
  snapshots: {
    key: string;
    value: Snapshot;
    indexes: { projectId: string };
  };
  dailyStats: {
    key: string;
    value: DailyStat;
    indexes: { projectId: string };
  };
  sprints: {
    key: string;
    value: Sprint;
    indexes: { projectId: string };
  };
  settings: {
    key: string;
    value: Settings;
  };
}

export type ProjectStoreName =
  | 'docs'
  | 'characters'
  | 'places'
  | 'events'
  | 'notes'
  | 'snapshots'
  | 'dailyStats'
  | 'sprints';

export type AnyStoreName = ProjectStoreName | 'projects' | 'settings';

let dbPromise: Promise<IDBPDatabase<AtelierSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<AtelierSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<AtelierSchema>('atelier-scriptum', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        const projectStores: ProjectStoreName[] = [
          'docs',
          'characters',
          'places',
          'events',
          'notes',
          'snapshots',
          'dailyStats',
          'sprints',
        ];
        for (const name of projectStores) {
          if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath: 'id' });
            store.createIndex('projectId', 'projectId');
          }
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function put<S extends AnyStoreName>(
  store: S,
  value: AtelierSchema[S]['value']
): Promise<void> {
  const db = await getDb();
  await db.put(store, value);
}

export async function del<S extends AnyStoreName>(
  store: S,
  key: string
): Promise<void> {
  const db = await getDb();
  await db.delete(store, key);
}

export async function getAll<S extends AnyStoreName>(
  store: S
): Promise<AtelierSchema[S]['value'][]> {
  const db = await getDb();
  return db.getAll(store);
}

export async function getById<S extends AnyStoreName>(
  store: S,
  key: string
): Promise<AtelierSchema[S]['value'] | undefined> {
  const db = await getDb();
  return db.get(store, key);
}

export async function getAllByProject<S extends ProjectStoreName>(
  store: S,
  projectId: string
): Promise<AtelierSchema[S]['value'][]> {
  const db = await getDb();
  return db.getAllFromIndex(store, 'projectId', projectId as never);
}

export async function deleteProjectCascade(projectId: string): Promise<void> {
  const db = await getDb();
  const stores: AnyStoreName[] = [
    'projects',
    'docs',
    'characters',
    'places',
    'events',
    'notes',
    'snapshots',
    'dailyStats',
    'sprints',
  ];
  const tx = db.transaction(stores, 'readwrite');
  await tx.objectStore('projects').delete(projectId);
  const projectStores: ProjectStoreName[] = [
    'docs',
    'characters',
    'places',
    'events',
    'notes',
    'snapshots',
    'dailyStats',
    'sprints',
  ];
  for (const name of projectStores) {
    const idx = tx.objectStore(name).index('projectId');
    let cursor = await idx.openCursor(projectId);
    while (cursor) {
      await cursor.delete();
      cursor = await cursor.continue();
    }
  }
  await tx.done;
}
