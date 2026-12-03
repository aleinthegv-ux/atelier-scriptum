import type { StructureTemplate } from '../types';

export interface TemplateBeat {
  label: string;
  start: number; // 0..1000
  end: number; // 0..1000
  isBand?: boolean;
}

export const TEMPLATE_LABELS: Record<StructureTemplate, string> = {
  libera: 'Timeline libera',
  'tre-atti': 'Struttura in 3 Atti',
  'viaggio-eroe': "Viaggio dell'Eroe",
  'save-the-cat': 'Save the Cat',
};

export const STRUCTURE_TEMPLATES: Record<StructureTemplate, TemplateBeat[]> = {
  libera: [],
  'tre-atti': [
    { label: 'Atto I · Impostazione', start: 0, end: 250, isBand: true },
    { label: 'Atto II · Confronto', start: 250, end: 750, isBand: true },
    { label: 'Atto III · Risoluzione', start: 750, end: 1000, isBand: true },
    { label: 'Incidente scatenante', start: 120, end: 120 },
    { label: 'Punto di svolta I', start: 250, end: 250 },
    { label: 'Midpoint', start: 500, end: 500 },
    { label: 'Punto di svolta II', start: 750, end: 750 },
    { label: 'Climax', start: 900, end: 900 },
  ],
  'viaggio-eroe': [
    { label: 'Mondo ordinario', start: 0, end: 80, isBand: true },
    { label: "Chiamata all'avventura", start: 85, end: 85 },
    { label: 'Rifiuto della chiamata', start: 150, end: 150 },
    { label: 'Incontro con il Mentore', start: 210, end: 210 },
    { label: 'Varco della prima soglia', start: 260, end: 260 },
    { label: 'Prove, alleati, nemici', start: 270, end: 460, isBand: true },
    { label: 'Avvicinamento alla caverna', start: 470, end: 470 },
    { label: 'Prova centrale', start: 530, end: 530 },
    { label: 'Ricompensa', start: 630, end: 630 },
    { label: 'Via del ritorno', start: 740, end: 740 },
    { label: 'Resurrezione', start: 860, end: 860 },
    { label: "Ritorno con l'elisir", start: 950, end: 1000, isBand: true },
  ],
  'save-the-cat': [
    { label: "Immagine d'apertura", start: 0, end: 0 },
    { label: 'Tema enunciato', start: 50, end: 50 },
    { label: 'Preparazione', start: 10, end: 100, isBand: true },
    { label: 'Catalizzatore', start: 120, end: 120 },
    { label: 'Dibattito', start: 120, end: 250, isBand: true },
    { label: 'Passaggio al II Atto', start: 250, end: 250 },
    { label: 'Storia B', start: 300, end: 300 },
    { label: 'Divertimento e giochi', start: 300, end: 500, isBand: true },
    { label: 'Midpoint', start: 500, end: 500 },
    { label: 'I cattivi si avvicinano', start: 500, end: 750, isBand: true },
    { label: 'Tutto è perduto', start: 750, end: 750 },
    { label: "Notte buia dell'anima", start: 750, end: 800, isBand: true },
    { label: 'Passaggio al III Atto', start: 800, end: 800 },
    { label: 'Finale', start: 800, end: 990, isBand: true },
    { label: 'Immagine di chiusura', start: 1000, end: 1000 },
  ],
};
