import type { JSONContent } from '@tiptap/react';

export type ProjectType = 'romanzo' | 'sceneggiatura' | 'poesia';
export type DocMode = ProjectType;
export type Status = 'idea' | 'bozza' | 'revisione' | 'definitivo';
export type LabelColor =
  | 'terracotta'
  | 'ottone'
  | 'salvia'
  | 'tortora'
  | 'rosa-antico'
  | 'blu-inchiostro';
export type StructureTemplate =
  | 'libera'
  | 'tre-atti'
  | 'viaggio-eroe'
  | 'save-the-cat';

export interface Lane {
  id: string;
  name: string;
  color: LabelColor;
}

export interface Project {
  id: string;
  type: ProjectType;
  title: string;
  subtitle: string;
  author: string;
  wordGoal: number;
  dailyGoal: number;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
  structureTemplate: StructureTemplate;
  lanes: Lane[];
  dropCap: boolean;
  poetryAlign?: 'center' | 'left';
}

export interface Doc {
  id: string;
  projectId: string;
  parentId: string | null;
  kind: 'parte' | 'scena';
  order: number;
  title: string;
  status: Status;
  label: LabelColor | null;
  povId: string | null;
  placeId: string | null;
  mode: DocMode | null;
  synopsis: string;
  content: JSONContent | null;
  text: string;
  wordCount: number;
  updatedAt: number;
}

export type RelationType =
  | 'alleato'
  | 'rivale'
  | 'segreto'
  | 'famiglia'
  | 'mentore'
  | 'amore'
  | 'nemico';

export interface Relation {
  targetId: string;
  type: RelationType;
  note: string;
}

export interface Character {
  id: string;
  projectId: string;
  name: string;
  role: string;
  archetype: string;
  desire: string;
  flaw: string;
  arc: string;
  physical: string;
  psychology: string;
  notes: string;
  portrait: string | null;
  sigilColor: LabelColor;
  relations: Relation[];
  createdAt: number;
}

export interface Place {
  id: string;
  projectId: string;
  name: string;
  kind: string;
  parentId: string | null;
  sights: string;
  smells: string;
  sounds: string;
  atmosphere: string;
  climate: string;
  notes: string;
  image: string | null;
  createdAt: number;
}

export interface TimelineEvent {
  id: string;
  projectId: string;
  laneId: string;
  title: string;
  description: string;
  dateLabel: string;
  position: number; // 0..1000
  duration: number; // min 10
  docIds: string[];
  characterIds: string[];
  placeId: string | null;
  color: LabelColor | null;
}

export type NoteColor = 'ottone' | 'salvia' | 'terracotta' | 'carta';

export interface Note {
  id: string;
  projectId: string;
  docId: string;
  text: string;
  color: NoteColor;
  anchorText: string;
  createdAt: number;
}

export interface Snapshot {
  id: string;
  projectId: string;
  docId: string;
  label: string;
  content: JSONContent | null;
  text: string;
  wordCount: number;
  createdAt: number;
}

export interface DailyStat {
  id: string; // `${projectId}:${YYYY-MM-DD}`
  projectId: string;
  date: string; // YYYY-MM-DD
  startWords: number;
  endWords: number;
}

export interface Sprint {
  id: string;
  projectId: string;
  startedAt: number;
  durationMin: number;
  netWords: number;
  completed: boolean;
}

export interface Settings {
  id: 'app';
  theme: 'giorno' | 'sera';
  binderWidth: number;
  splitRatio: number;
}

export type Section =
  | 'manoscritto'
  | 'timeline'
  | 'personaggi'
  | 'luoghi'
  | 'bacheca'
  | 'officina';

export type InspectorTarget =
  | { kind: 'character'; id: string }
  | { kind: 'place'; id: string }
  | { kind: 'event'; id: string }
  | { kind: 'doc'; id: string };

export const LABEL_COLORS: Record<
  LabelColor,
  { name: string; hex: string; soft: string }
> = {
  terracotta: {
    name: 'Terracotta',
    hex: '#B56733',
    soft: 'rgba(181, 103, 51, 0.16)',
  },
  ottone: {
    name: 'Ottone',
    hex: '#9A7B3E',
    soft: 'rgba(154, 123, 62, 0.16)',
  },
  salvia: {
    name: 'Salvia',
    hex: '#4F6554',
    soft: 'rgba(79, 101, 84, 0.16)',
  },
  tortora: {
    name: 'Tortora',
    hex: '#6E6256',
    soft: 'rgba(110, 98, 86, 0.16)',
  },
  'rosa-antico': {
    name: 'Rosa antico',
    hex: '#9E5C58',
    soft: 'rgba(158, 92, 88, 0.16)',
  },
  'blu-inchiostro': {
    name: 'Blu inchiostro',
    hex: '#445C72',
    soft: 'rgba(68, 92, 114, 0.16)',
  },
};

export const STATUS_META: Record<
  Status,
  { label: string; short: string; color: string; bg: string }
> = {
  idea: {
    label: 'Idea',
    short: 'ID',
    color: '#6E6256',
    bg: 'rgba(110, 98, 86, 0.14)',
  },
  bozza: {
    label: 'Bozza',
    short: 'BZ',
    color: '#9A7B3E',
    bg: 'rgba(154, 123, 62, 0.16)',
  },
  revisione: {
    label: 'Revisione',
    short: 'RV',
    color: '#B56733',
    bg: 'rgba(181, 103, 51, 0.16)',
  },
  definitivo: {
    label: 'Definitivo',
    short: 'DF',
    color: '#4F6554',
    bg: 'rgba(79, 101, 84, 0.18)',
  },
};

export const RELATION_META: Record<
  RelationType,
  { label: string; color: string }
> = {
  alleato: { label: 'Alleato', color: '#4F6554' },
  rivale: { label: 'Rivale', color: '#B56733' },
  segreto: { label: 'Segreto', color: '#9A7B3E' },
  famiglia: { label: 'Famiglia', color: '#445C72' },
  mentore: { label: 'Mentore', color: '#6E6256' },
  amore: { label: 'Amore', color: '#9E5C58' },
  nemico: { label: 'Nemico', color: '#8A382C' },
};
