import { getAll, getAllByProject, getById, getDb, type AnyStoreName } from './db';
import { download } from '../lib/export';
import { todayISO } from '../lib/format';

const ALL_STORES: AnyStoreName[] = [
  'projects',
  'docs',
  'characters',
  'places',
  'events',
  'notes',
  'snapshots',
  'dailyStats',
  'sprints',
  'settings',
];

interface BackupPayload {
  app: 'atelier-scriptum';
  version: number;
  exportedAt: number;
  scope?: 'full' | 'project';
  data: Record<string, unknown[]>;
}

export async function exportBackup(): Promise<void> {
  const data: Record<string, unknown[]> = {};
  for (const s of ALL_STORES) {
    data[s] = await getAll(s);
  }
  const payload: BackupPayload = {
    app: 'atelier-scriptum',
    version: 1,
    exportedAt: Date.now(),
    scope: 'full',
    data,
  };
  download(
    `atelier-scriptum-backup-${todayISO()}.json`,
    JSON.stringify(payload, null, 2),
    'application/json'
  );
}

export async function exportProjectJson(projectId: string): Promise<void> {
  const project = await getById('projects', projectId);
  if (!project) return;
  const data: Record<string, unknown[]> = {
    projects: [project],
    docs: await getAllByProject('docs', projectId),
    characters: await getAllByProject('characters', projectId),
    places: await getAllByProject('places', projectId),
    events: await getAllByProject('events', projectId),
    notes: await getAllByProject('notes', projectId),
    snapshots: await getAllByProject('snapshots', projectId),
    dailyStats: await getAllByProject('dailyStats', projectId),
    sprints: await getAllByProject('sprints', projectId),
  };
  const payload: BackupPayload = {
    app: 'atelier-scriptum',
    version: 1,
    exportedAt: Date.now(),
    scope: 'project',
    data,
  };
  const safeName = project.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '') || 'progetto';
  download(
    `${safeName}-${todayISO()}.json`,
    JSON.stringify(payload, null, 2),
    'application/json'
  );
}

export async function importBackup(
  file: File,
  mode: 'sostituisci' | 'unisci'
): Promise<{ projectsImported: number }> {
  let raw: string;
  try {
    raw = await file.text();
  } catch {
    throw new Error('Impossibile leggere il file selezionato.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Il file non contiene un JSON valido.');
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed as BackupPayload).app !== 'atelier-scriptum' ||
    !(parsed as BackupPayload).data ||
    typeof (parsed as BackupPayload).data !== 'object'
  ) {
    throw new Error(
      'Formato non riconosciuto: seleziona un backup esportato da Atelier Scriptum.'
    );
  }

  const payload = parsed as BackupPayload;
  const db = await getDb();
  const storesToTouch = ALL_STORES.filter((s) => Array.isArray(payload.data[s]));

  if (storesToTouch.length === 0) {
    throw new Error('Il file di backup non contiene dati da ripristinare.');
  }

  const tx = db.transaction(
    mode === 'sostituisci' ? ALL_STORES : storesToTouch,
    'readwrite'
  );

  if (mode === 'sostituisci') {
    for (const s of ALL_STORES) {
      await tx.objectStore(s).clear();
    }
  }

  for (const s of storesToTouch) {
    const items = payload.data[s] ?? [];
    const os = tx.objectStore(s);
    for (const item of items) {
      if (item && typeof item === 'object' && 'id' in item) {
        await os.put(item as never);
      }
    }
  }

  await tx.done;
  const projectsCount = Array.isArray(payload.data.projects)
    ? payload.data.projects.length
    : 0;
  return { projectsImported: projectsCount };
}
