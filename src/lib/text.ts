import type { JSONContent } from '@tiptap/react';

export function jsonToPlain(node: JSONContent | null | undefined): string {
  if (!node) return '';
  if (node.type === 'text') {
    return node.text ?? '';
  }
  if (node.type === 'mention') {
    const label = (node.attrs?.label as string) ?? '';
    return label;
  }
  if (node.type === 'hardBreak') {
    return '\n';
  }
  if (node.type === 'horizontalRule') {
    return '\n* * *\n';
  }
  const children = node.content ?? [];
  if (node.type === 'doc') {
    return children.map((c) => jsonToPlain(c)).join('\n');
  }
  return children.map((c) => jsonToPlain(c)).join('');
}

export function countWords(text: string): number {
  const matches = text.match(/[\p{L}\p{N}'’]+/gu);
  return matches ? matches.length : 0;
}

export const ITALIAN_STOPWORDS = new Set([
  'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', "un'",
  'di', 'a', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra',
  'del', 'dello', 'della', 'dei', 'degli', 'delle',
  'al', 'allo', 'alla', 'ai', 'agli', 'alle',
  'dal', 'dallo', 'dalla', 'dai', 'dagli', 'dalle',
  'nel', 'nello', 'nella', 'nei', 'negli', 'nelle',
  'sul', 'sullo', 'sulla', 'sui', 'sugli', 'sulle',
  'col', 'coi',
  'e', 'ed', 'o', 'od', 'ma', 'però', 'eppure', 'anche', 'se', 'che', 'chi', 'cui',
  'come', 'dove', 'quando', 'mentre', 'perché', 'poiché', 'benché', 'quindi', 'dunque',
  'non', 'più', 'meno', 'già', 'ora', 'qui', 'lì', 'là', 'qua', 'su', 'giù',
  'io', 'tu', 'lui', 'lei', 'esso', 'essa', 'noi', 'voi', 'loro', 'essi', 'esse',
  'mi', 'ti', 'si', 'ci', 'vi', 'lo', 'la', 'li', 'le', 'ne', 'gli',
  'me', 'te', 'sé', 'ce', 've',
  'mio', 'mia', 'miei', 'mie', 'tuo', 'tua', 'tuoi', 'tue', 'suo', 'sua', 'suoi', 'sue',
  'nostro', 'nostra', 'nostri', 'nostre', 'vostro', 'vostra', 'vostri', 'vostre',
  'questo', 'questa', 'questi', 'queste', 'quello', 'quella', 'quelli', 'quelle',
  'quel', 'quell', 'questa', 'quest',
  'sono', 'sei', 'è', 'siamo', 'siete', 'era', 'ero', 'eri', 'eravamo', 'eravate', 'erano',
  'fui', 'fu', 'furono', 'stato', 'stata', 'stati', 'state', 'essere', 'sia', 'siano',
  'ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno', 'avevo', 'aveva', 'avevano',
  'ebbi', 'ebbe', 'ebbero', 'avuto', 'avere', 'abbia', 'abbiano',
  'fa', 'fai', 'fanno', 'fare', 'fatto', 'stare', 'sta', 'stanno',
  'va', 'vai', 'vanno', 'andare', 'può', 'puoi', 'possono', 'deve', 'devono',
  'tutto', 'tutta', 'tutti', 'tutte', 'altro', 'altra', 'altri', 'altre',
  'ogni', 'alcun', 'alcuno', 'alcuna', 'alcuni', 'alcune', 'nessun', 'nessuno', 'nessuna',
  'molto', 'molta', 'molti', 'molte', 'poco', 'poca', 'pochi', 'poche',
  'prima', 'dopo', 'senza', 'verso', 'sotto', 'sopra', 'contro', 'dentro', 'fuori',
  'così', 'allora', 'poi', 'ancora', 'sempre', 'mai', 'quasi', 'solo', 'soltanto',
  'forse', 'davvero', 'proprio', 'bene', 'male', 'sì', 'no', 'niente', 'nulla',
  'c', 'l', 'un', 'd', 's', 'n', 'm', 't', 'v',
]);

export const TIC_WORDS = [
  'improvvisamente',
  "all'improvviso",
  'molto',
  'davvero',
  'proprio',
  'poi',
  'quasi',
  'sembrava',
  'cominciò',
  'iniziò',
  'sentì',
  'vide',
  'ancora',
  'forse',
  'così',
  'solo',
  'tutto',
  'qualcosa',
  'subito',
  'comunque',
  'praticamente',
  'effettivamente',
  'ovviamente',
];

export function textToBasicJson(text: string, screenplay = false): JSONContent {
  const lines = text.split('\n');
  if (screenplay) {
    return {
      type: 'doc',
      content: (lines.length ? lines : ['']).map((line) => ({
        type: 'action',
        content: line ? [{ type: 'text', text: line }] : undefined,
      })),
    };
  }
  return {
    type: 'doc',
    content: (lines.length ? lines : ['']).map((line) => ({
      type: 'paragraph',
      content: line ? [{ type: 'text', text: line }] : undefined,
    })),
  };
}
