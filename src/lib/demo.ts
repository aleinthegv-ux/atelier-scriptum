import type { JSONContent } from '@tiptap/react';
import { getDb, put } from '../db/db';
import { todayISO } from './format';
import { countWords, jsonToPlain } from './text';
import type {
  Character,
  DailyStat,
  Doc,
  Lane,
  Note,
  Place,
  Project,
  Snapshot,
  TimelineEvent,
} from '../types';

type IdMap = Record<string, string>;

function makeIds(keys: string[]): IdMap {
  const m: IdMap = {};
  for (const k of keys) m[k] = crypto.randomUUID();
  return m;
}

function parseInlineWithMentions(
  line: string,
  ids: IdMap
): JSONContent[] {
  const out: JSONContent[] = [];
  const rx = /@\{(c|p|e):([^|}]+)\|([^}]+)\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(line)) !== null) {
    if (m.index > last) {
      out.push({ type: 'text', text: line.slice(last, m.index) });
    }
    const code = m[1];
    const key = m[2];
    const label = m[3];
    const kind =
      code === 'c' ? 'character' : code === 'p' ? 'place' : 'event';
    out.push({
      type: 'mention',
      attrs: {
        id: ids[key] ?? key,
        kind,
        label,
      },
    });
    last = m.index + m[0].length;
  }
  if (last < line.length) {
    out.push({ type: 'text', text: line.slice(last) });
  }
  return out;
}

function paragraphsDoc(lines: string[], ids: IdMap): JSONContent {
  return {
    type: 'doc',
    content: lines.map((line) => {
      if (line === '---') return { type: 'horizontalRule' };
      const inline = parseInlineWithMentions(line, ids);
      return {
        type: 'paragraph',
        content: inline.length ? inline : undefined,
      };
    }),
  };
}

function spNode(
  type:
    | 'sceneHeading'
    | 'action'
    | 'character'
    | 'parenthetical'
    | 'dialogue'
    | 'transition',
  text: string,
  ids: IdMap
): JSONContent {
  const inline = parseInlineWithMentions(text, ids);
  return {
    type,
    content: inline.length ? inline : undefined,
  };
}

export async function loadDemoProjects(): Promise<string[]> {
  const now = Date.now();
  const createdIds: string[] = [];

  // ============================================================================
  // 1. ROMANZO: "Il Cartografo delle Maree"
  // ============================================================================
  {
    const ids = makeIds([
      'proj',
      'part1', 'part2', 'part3',
      's11', 's12', 's13',
      's21', 's22', 's23',
      's31', 's32', 's33',
      'cMatteo', 'cLivia', 'cVittore', 'cElena', 'cGiacomo', 'cSorina',
      'pSerenissa', 'pFanale', 'pArchivio', 'pTorba', 'pFaro', 'pArsenale',
      'lMain', 'lDebt', 'lLivia',
      'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10',
    ]);

    const lanes: Lane[] = [
      { id: ids.lMain, name: 'Trama principale', color: 'terracotta' },
      { id: ids.lDebt, name: 'Sottotrama: il debito', color: 'ottone' },
      { id: ids.lLivia, name: 'Arco di Livia', color: 'salvia' },
    ];

    const project: Project = {
      id: ids.proj,
      type: 'romanzo',
      title: 'Il Cartografo delle Maree',
      subtitle: 'Cronache della laguna di Serenissa, 1784',
      author: 'Studio Dimostrativo',
      wordGoal: 80000,
      dailyGoal: 800,
      createdAt: now - 86400000 * 14,
      updatedAt: now - 3600000 * 2,
      lastOpenedAt: now - 3600000 * 2,
      structureTemplate: 'tre-atti',
      lanes,
      dropCap: true,
    };
    await put('projects', project);
    createdIds.push(project.id);

    const characters: Character[] = [
      {
        id: ids.cMatteo,
        projectId: project.id,
        name: 'Matteo Bellini',
        role: 'Protagonista · Idrografo',
        archetype: 'Eroe',
        desire: 'Completare la carta segreta dei fondali prima che la Serenissima venda i canali alla compagnia olandese.',
        flaw: 'Crede che ogni conflitto umano possa risolversi con una misura esatta e rimanda le scelte morali.',
        arc: 'Dalla neutralità dello studioso alla responsabilità civile di chi brucia la propria mappa per salvare gli abitanti delle barene.',
        physical: 'Trentaquattro anni, dita macchiate d’inchiostro ferrogallico, passo misurato, una lente d’ottone appesa al panciotto.',
        psychology: 'Meticoloso, riservato, annota le variazioni del vento anche nei giorni di febbre.',
        notes: 'Tiene un taccuino cifrato cucito dentro la fodera del cappotto.',
        portrait: null,
        sigilColor: 'terracotta',
        relations: [
          { targetId: ids.cLivia, type: 'alleato', note: 'Condividono l’accesso notturno alle casse dell’Archivio.' },
          { targetId: ids.cVittore, type: 'rivale', note: 'Gli deve trecento ducati per gli strumenti persi nella secca.' },
          { targetId: ids.cGiacomo, type: 'mentore', note: 'Vecchio maestro che gli lasciò l’astrolabio spezzato.' },
        ],
        createdAt: now - 10000,
      },
      {
        id: ids.cLivia,
        projectId: project.id,
        name: 'Livia Contarini',
        role: 'Archivista e tipografa',
        archetype: 'Alleato',
        desire: 'Stampare di nascosto i vecchi portolani proibiti e svelare la frode sulle chiuse.',
        flaw: 'Diffida di chiunque chieda pazienza; agisce spesso prima che i complici siano pronti.',
        arc: 'Impara a fidarsi della lentezza strategica di Matteo senza rinunciare al proprio coraggio.',
        physical: 'Capelli raccolti in una rete di seta scura, polsini sempre rimboccati, sguardo diretto.',
        psychology: 'Lucida, ironica, memoria prodigiosa per le date e i numeri di registro.',
        notes: 'Nasconde i caratteri mobili in piombo sotto le assi del torchio.',
        portrait: null,
        sigilColor: 'salvia',
        relations: [
          { targetId: ids.cMatteo, type: 'amore', note: 'Un affetto trattenuto tra le lampade ad olio della sala grande.' },
          { targetId: ids.cElena, type: 'segreto', note: 'Conserva una lettera firmata da Elena sulla chiusura di San Marco.' },
        ],
        createdAt: now - 9000,
      },
      {
        id: ids.cVittore,
        projectId: project.id,
        name: 'Vittore Malipiero',
        role: 'Provveditore alle Acque',
        archetype: 'Ombra',
        desire: 'Ottenere il monopolio dei pedaggi lagunari prima del cambio di dogado.',
        flaw: 'Confonde la paura altrui con la fedeltà.',
        arc: 'Resta prigioniero delle sue stesse dighe quando l’acqua alta supera i segni di pietra.',
        physical: 'Mantello di panno grigio con bottoni d’argento, voce bassa che costringe chi ascolta a sporgersi.',
        psychology: 'Calcolatore, paziente, allergico all’improvvisazione.',
        notes: '',
        portrait: null,
        sigilColor: 'blu-inchiostro',
        relations: [
          { targetId: ids.cMatteo, type: 'nemico', note: 'Vuole sequestrare i rilievi dell’Isola della Torba.' },
          { targetId: ids.cElena, type: 'famiglia', note: 'Zio paterno, ne controlla la dote.' },
        ],
        createdAt: now - 8000,
      },
      {
        id: ids.cElena,
        projectId: project.id,
        name: 'Elena Malipiero',
        role: 'Ereditiera e mecenate',
        archetype: 'Mutaforma',
        desire: 'Riscattare la propria indipendenza dai vincoli della casa Malipiero.',
        flaw: 'Tiene il piede in due staffe fino all’ultimo istante.',
        arc: 'Sceglie di consegnare le chiavi della darsena privata ai barcaioli.',
        physical: 'Guanti di capretto crema, passo leggero, spilla a forma di rosa dei venti.',
        psychology: 'Ambiziosa, diplomatica, abituata a leggere le stanze in tre secondi.',
        notes: '',
        portrait: null,
        sigilColor: 'rosa-antico',
        relations: [
          { targetId: ids.cVittore, type: 'famiglia', note: 'Nipote ribelle.' },
          { targetId: ids.cLivia, type: 'alleato', note: 'Finanzia in segreto l’acquisto della carta di Fabriano.' },
        ],
        createdAt: now - 7000,
      },
      {
        id: ids.cGiacomo,
        projectId: project.id,
        name: 'Giacomo Zanchi',
        role: 'Maestro vetraio e guardiano del faro',
        archetype: 'Mentore',
        desire: 'Proteggere le lenti di Fresnel costruite per il faro della Torba.',
        flaw: 'Non lascia mai l’isola e sottovaluta la rapidità dei messi cittadini.',
        arc: 'Affida a Matteo il registro completo delle maree storiche.',
        physical: 'Barba sale e pepe, mani callose dal calore della fornace.',
        psychology: 'Contemplativo, parla per proverbi marini.',
        notes: '',
        portrait: null,
        sigilColor: 'ottone',
        relations: [
          { targetId: ids.cMatteo, type: 'mentore', note: 'Gli insegnò a leggere i colori del limo.' },
        ],
        createdAt: now - 6000,
      },
      {
        id: ids.cSorina,
        projectId: project.id,
        name: 'Sorina Dalle Ore',
        role: 'Ostessa del Fanale',
        archetype: 'Araldo',
        desire: 'Tenere la taverna fuori dalle retate degli sbirri.',
        flaw: 'Vende informazioni a chi paga puntuale, finché non tocca i suoi ragazzi.',
        arc: 'Diventa il nodo di trasmissione dei messaggi tra città e barene.',
        physical: 'Grembiule di lino grezzo, treccia spessa fermata con uno spillone d’ottone.',
        psychology: 'Pragmatica, attenta a ogni moneta falsa.',
        notes: '',
        portrait: null,
        sigilColor: 'tortora',
        relations: [
          { targetId: ids.cVittore, type: 'segreto', note: 'Sa che gli sbirri di Vittore sbarcano di notte al pontile sud.' },
        ],
        createdAt: now - 5000,
      },
    ];
    for (const c of characters) await put('characters', c);

    const places: Place[] = [
      {
        id: ids.pSerenissa,
        projectId: project.id,
        name: 'Città di Serenissa',
        kind: 'Città lagunare',
        parentId: null,
        sights: 'Facciate di pietra d’Istria scrostata dalla salsedine, bricole di rovere che emergono dalla foschia.',
        smells: 'Salmastro, fumo di legna umida, cera fusa e caffè tostato nei campielli.',
        sounds: 'Sciabordio regolare delle prue contro i gradini, campane di bronzo sfasate di un quarto d’ora.',
        atmosphere: 'Sospesa e febbrile: tutti aspettano il decreto d’autunno.',
        climate: 'Nebbia fitta al mattino, scirocco caldo dopo mezzogiorno.',
        notes: 'I pontili principali sono controllati dalle guardie del Provveditore.',
        image: null,
        createdAt: now - 10000,
      },
      {
        id: ids.pFanale,
        projectId: project.id,
        name: 'Taverna del Fanale',
        kind: 'Interno · Ritrovo',
        parentId: ids.pSerenissa,
        sights: 'Tavoli di noce segnati da boccali, una lanterna marina appesa alla trave centrale.',
        smells: 'Vino rosso aspro, sarde in saor, tabacco da pipa e mantelli bagnati.',
        sounds: 'Mormorio di rematori, dadi d’osso sul legno, crepitio della stufa.',
        atmosphere: 'Riparo ambiguo: caldo ma pieno d’orecchie.',
        climate: 'Umido vicino alla porta d’acqua, torrido attorno al focolare.',
        notes: 'Sul retro c’è una botola che dà su un rio secondario.',
        image: null,
        createdAt: now - 9000,
      },
      {
        id: ids.pArchivio,
        projectId: project.id,
        name: 'Archivio dei Portolani',
        kind: 'Edificio pubblico',
        parentId: ids.pSerenissa,
        sights: 'Scaffali alti sei metri in legno di larice, cilindri di latta etichettati a mano, leggii inclinati.',
        smells: 'Pergamena secca, colla di pesce, polvere di gesso e olio di lino.',
        sounds: 'Fruscio di rotoli srotolati, ticchettio lento del pendolo nell’atrio.',
        atmosphere: 'Silenzio severo, interrotto solo dai passi del custode.',
        climate: 'Fresco e asciutto tutto l’anno per proteggere le carte.',
        notes: 'La terza corsia ospita le mappe anteriori al 1650.',
        image: null,
        createdAt: now - 8000,
      },
      {
        id: ids.pArsenale,
        projectId: project.id,
        name: 'Darsena Vecchia',
        kind: 'Cantiere navale',
        parentId: ids.pSerenissa,
        sights: 'Scheletri di burchielli in secca, corde di canapa arrotolate, gru in quercia.',
        smells: 'Pece bollente, segatura di larice, ferro arrugginito.',
        sounds: 'Colpi di maglio sulla stoppa, fischi di manovra, vento tra le capriate.',
        atmosphere: 'Laboriosa di giorno, deserta e pericolosa dopo il coprifuoco.',
        climate: 'Esposta alla bora di tramontana.',
        notes: '',
        image: null,
        createdAt: now - 7000,
      },
      {
        id: ids.pTorba,
        projectId: project.id,
        name: 'Isola della Torba',
        kind: 'Isola minore',
        parentId: null,
        sights: 'Canne palustri alte quanto un uomo, canali stretti dove passa una sola sandola, orti salmastri.',
        smells: 'Fango scuro della marea bassa, rosmarino selvatico, torba umida.',
        sounds: 'Volo improvviso degli aironi, vento rasoterra sulle erbe.',
        atmosphere: 'Selvatica, fuori dalla giurisdizione ordinaria della città.',
        climate: 'Venti tesi e cieli larghi.',
        notes: 'I canali cambiano profondità ogni mese: servono gli appunti di Matteo.',
        image: null,
        createdAt: now - 6000,
      },
      {
        id: ids.pFaro,
        projectId: project.id,
        name: 'Faro della Torba',
        kind: 'Torre ottagonale',
        parentId: ids.pTorba,
        sights: 'Scala a chiocciola in pietra grigia, camera della lanterna con prismi di cristallo molato.',
        smells: 'Olio di colza bruciato, vetro caldo, vento d’alta quota.',
        sounds: 'Vibrazione dei vetri alle raffiche, rotazione meccanica del contrappeso.',
        atmosphere: 'Solitaria e luminosa: si vede tutta la laguna a trecentosessanta gradi.',
        climate: 'Batte sempre aria di mare.',
        notes: 'Custodito da Giacomo Zanchi.',
        image: null,
        createdAt: now - 5000,
      },
    ];
    for (const p of places) await put('places', p);

    const partsData = [
      { id: ids.part1, title: 'Parte prima · Le acque basse', order: 0 },
      { id: ids.part2, title: 'Parte seconda · Il registro rubato', order: 1 },
      { id: ids.part3, title: 'Parte terza · La grande marea', order: 2 },
    ];
    for (const pt of partsData) {
      await put('docs', {
        id: pt.id,
        projectId: project.id,
        parentId: null,
        kind: 'parte',
        order: pt.order,
        title: pt.title,
        status: 'definitivo',
        label: null,
        povId: null,
        placeId: null,
        mode: null,
        synopsis: '',
        content: null,
        text: '',
        wordCount: 0,
        updatedAt: now,
      });
    }

    const scenesSpec: Array<{
      id: string;
      parentId: string;
      order: number;
      title: string;
      status: Doc['status'];
      label: Doc['label'];
      povId: string;
      placeId: string;
      synopsis: string;
      lines: string[];
    }> = [
      {
        id: ids.s11,
        parentId: ids.part1,
        order: 0,
        title: '1. Il segno sul gradino',
        status: 'definitivo',
        label: 'terracotta',
        povId: ids.cMatteo,
        placeId: ids.pSerenissa,
        synopsis: 'Matteo scopre che l’acqua alta ha superato la tacca del 1742 e riceve una convocazione sospetta.',
        lines: [
          'La marea si ritirava lasciando una striscia verde sui gradini di pietra d’Istria, più alta di due dita rispetto al segno inciso nel settembre precedente. @{c:' + ids.cMatteo + '|Matteo Bellini} si chinò con il regolo d’ottone tra le dita intorpidite dall’alba, annotando la misura sul margine umido del taccuino prima che la nebbia di @{p:' + ids.pSerenissa + '|Città di Serenissa} si richiudesse sul canale.',
          '«Non è solo acqua di scirocco» disse una voce alle sue spalle. Un barcaiolo incappucciato appoggiò il remo alla bricola e gli porse una busta sigillata con cera scura. «Il provveditore vi attende prima di vespro. E non chiede i vostri calcoli sui ponti.»',
          'Matteo infilò la lettera nella tasca interna del cappotto, accanto alla lente. Sapeva che @{c:' + ids.cVittore + '|Vittore Malipiero} non convocava mai un idrografo senza aver già deciso quali canali prosciugare e quali lasciare all’arbitrio del fango. Guardò verso l’imbocco dell’@{p:' + ids.pArchivio + '|Archivio dei Portolani}, dove una finestra del secondo piano aveva appena spento la candela.',
          '---',
          'Più tardi, mentre attraversava il campiello dei Miracoli, incrociò @{c:' + ids.cLivia + '|Livia Contarini} carica di risme legate con lo spago di canapa. Non si fermarono a parlare apertamente, ma lei lasciò cadere nello sguardo un avvertimento preciso: i registri del catasto vecchio erano stati spostati nella notte.',
          '«Passate dal torchio dopo il suono della campana» sussurrò sfiorandogli la manica. «Qualcuno ha tagliato tre fogli dal portolano della Torba.»',
        ],
      },
      {
        id: ids.s12,
        parentId: ids.part1,
        order: 1,
        title: '2. La lanterna del Fanale',
        status: 'revisione',
        label: 'ottone',
        povId: ids.cMatteo,
        placeId: ids.pFanale,
        synopsis: 'Nella taverna del porto Matteo tratta con Sorina e apprende del debito ceduto agli sbirri.',
        lines: [
          'Alla @{p:' + ids.pFanale + '|Taverna del Fanale} il fumo delle pipe si stratificava sotto le travi come una seconda marea. @{c:' + ids.cSorina + '|Sorina Dalle Ore} versò due dita di vino nero senza chiedere permesso, asciugando il banco con un gesto rapido che tradiva la fretta.',
          '«Le vostre cambiali hanno cambiato padrone stamattina, maestro» disse abbassando il tono quanto bastava per non coprire il rumore dei dadi al tavolo vicino. «Non le tiene più il mercante di legname. Le ha comprate la casa di @{c:' + ids.cVittore + '|Vittore Malipiero}.»',
          '@{c:' + ids.cMatteo + '|Matteo Bellini} sentì il legno della panca raffreddarsi sotto le palme. Trecento ducati erano il prezzo esatto dei suoi strumenti perduti nella tempesta di novembre, ma in mano al Provveditore diventavano una catena corta abbastanza da trascinarlo davanti al tribunale delle acque.',
          '«E cosa chiede in cambio del silenzio?» domandò.',
          '«Che la vostra prossima mappa mostri fondali navigabili dove invece ci sono solo secche» rispose Sorina, posando una chiave di ferro ossidata sotto il bicchiere. «Se dovete uscire senza farvi vedere dal pontile grande, la porta sul rio resta aperta fino a mezzanotte.»',
        ],
      },
      {
        id: ids.s13,
        parentId: ids.part1,
        order: 2,
        title: '3. Polvere di larice',
        status: 'bozza',
        label: 'salvia',
        povId: ids.cLivia,
        placeId: ids.pArchivio,
        synopsis: 'Livia copia in segreto le vecchie carte delle chiuse e scopre una firma di Elena.',
        lines: [
          'Nell’@{p:' + ids.pArchivio + '|Archivio dei Portolani} il silenzio aveva il peso della carta pressata. @{c:' + ids.cLivia + '|Livia Contarini} lavorava con una sola candela schermata da un foglio di pergamena oleata, ricopiando a matita di piombo le quote delle antiche chiuse costruite tre secoli prima.',
          'Tra le pagine del registro settimo trovò ciò che nessuno avrebbe dovuto lasciare in vista: una ricevuta di consegna firmata da @{c:' + ids.cElena + '|Elena Malipiero} per il trasporto di pietra bianca verso l’@{p:' + ids.pTorba + '|Isola della Torba}. Perché la nipote del Provveditore pagava di tasca propria materiali destinati a sbarrare i canali dei pescatori?',
          '«Se @{c:' + ids.cMatteo + '|Matteo Bellini} avesse visto questa data» mormorò piegando il foglio lungo la nervatura della carta, «avrebbe già capito che il progetto delle dighe è iniziato prima del decreto.»',
          'Un passo leggero risuonò lungo la ballatoia superiore. Livia spense lo stoppino tra due dita umide e restò immobile dietro il settimo scaffale, trattenendo il respiro finché la porta di larice non scattò di nuovo.',
        ],
      },
      {
        id: ids.s21,
        parentId: ids.part2,
        order: 0,
        title: '4. La traversata nella nebbia',
        status: 'revisione',
        label: 'blu-inchiostro',
        povId: ids.cMatteo,
        placeId: ids.pTorba,
        synopsis: 'Matteo raggiunge di notte l’Isola della Torba per mettere in salvo i rilievi originali.',
        lines: [
          'Senza lanterna a prua, la sandola scivolava tra i canneti dell’@{p:' + ids.pTorba + '|Isola della Torba} guidata soltanto dal suono dell’acqua contro il fondo piatto. @{c:' + ids.cMatteo + '|Matteo Bellini} conosceva ciascuna svolta grazie ai rilievi compiuti l’estate prima con @{c:' + ids.cGiacomo + '|Giacomo Zanchi}, quando il fango scuro odorava ancora di sale caldo.',
          '«Siete in ritardo» disse Giacomo affacciandosi dalla soglia del @{p:' + ids.pFaro + '|Faro della Torba} con un mantello gettato sulle spalle. «Una barca a quattro remi ha bordeggiato il canale maestro fino a un’ora fa.»',
          'Salirono insieme la scala a chiocciola fino alla camera delle lenti. Da lassù @{p:' + ids.pSerenissa + '|Città di Serenissa} pareva una costellazione bassa immersa nel vapore. Matteo aprì la custodia di cuoio e stese la carta madre sul tavolo di pietra: le linee di profondità tracciate a inchiostro rosso rivelavano un banco di sabbia vivo che avrebbe stritolato qualunque vascello di grande pescaggio.',
          '«Se vendono il passaggio agli olandesi su mappe false» disse Matteo «la prima tempesta d’inverno spaccherà l’argine e sommergerà l’isola.»',
        ],
      },
      {
        id: ids.s22,
        parentId: ids.part2,
        order: 1,
        title: '5. Il patto nella darsena',
        status: 'bozza',
        label: 'rosa-antico',
        povId: ids.cLivia,
        placeId: ids.pArsenale,
        synopsis: 'Livia incontra Elena tra gli scafi in secca e decide di fidarsi di lei per la stampa.',
        lines: [
          'Alla @{p:' + ids.pArsenale + '|Darsena Vecchia} l’odore di pece bollente non era riuscito a coprire l’umidità della sera. @{c:' + ids.cElena + '|Elena Malipiero} attendeva sotto la carena rovesciata di un burchiello, con i guanti crema stretti intorno al manico dell’ombrello chiuso.',
          '«Avete portato la matrice?» chiese senza preamboli.',
          '@{c:' + ids.cLivia + '|Livia Contarini} non la mostrò subito. «Prima ditemi perché la vostra firma è sui registri dell’@{p:' + ids.pArchivio + '|Archivio dei Portolani}.»',
          'Elena sostenne lo sguardo senza arretrare. «Perché mio zio @{c:' + ids.cVittore + '|Vittore Malipiero} mi usa come prestanome per tenere i cantieri lontani dal suo sigillo. Ma se queste carte arrivano in Consiglio domani mattina, i suoi creditori bloccheranno l’appalto e io riavrò la mia libertà prima che scatti l’inverno.»',
          'Livia soppesò il rischio per un lungo secondo, poi estrasse il pacchetto cerato. «Cinque copie. Non una di meno. E una deve finire sulla scrivania dell’Avogaria.»',
        ],
      },
      {
        id: ids.s23,
        parentId: ids.part2,
        order: 2,
        title: '6. Conti di mezzanotte',
        status: 'idea',
        label: 'terracotta',
        povId: ids.cVittore,
        placeId: ids.pSerenissa,
        synopsis: 'Vittore scopre la fuga di Matteo e ordina il blocco dei canali della Torba.',
        lines: [
          'Nel proprio studio affacciato sul bacino di @{p:' + ids.pSerenissa + '|Città di Serenissa}, @{c:' + ids.cVittore + '|Vittore Malipiero} dispose le ricevute del debito in tre colonne regolari. Non alzò la voce quando il segretario gli riferì che @{c:' + ids.cMatteo + '|Matteo Bellini} aveva lasciato la città prima di mezzanotte.',
          '«Non importa dove dorma stanotte» rispose posando il fermacarte di bronzo sui fogli. «Importa dove attraccherà domani all’alba. Mandate due barche di guardia all’imbocco della @{p:' + ids.pTorba + '|Isola della Torba} e chiudete la catena della @{p:' + ids.pArsenale + '|Darsena Vecchia}.»',
          'Dalla finestra socchiusa entrava già il respiro caldo dello scirocco che annunciava la marea straordinaria.',
        ],
      },
      {
        id: ids.s31,
        parentId: ids.part3,
        order: 0,
        title: '7. Scirocco teso',
        status: 'bozza',
        label: 'ottone',
        povId: ids.cMatteo,
        placeId: ids.pFaro,
        synopsis: 'La grande marea sale di due piedi oltre le previsioni; il faro resta isolato.',
        lines: [
          'Alle quattro del mattino l’acqua copriva ormai tutta la fascia bassa dei canneti intorno al @{p:' + ids.pFaro + '|Faro della Torba}. @{c:' + ids.cGiacomo + '|Giacomo Zanchi} regolò il contrappeso della lanterna perché il fascio continuasse a spazzare la laguna nonostante il vento che piegava le imposte.',
          '«Se le paratie della @{p:' + ids.pArsenale + '|Darsena Vecchia} non vengono aperte entro un’ora» gridò @{c:' + ids.cMatteo + '|Matteo Bellini} sopra il fischio dell’aria «il riflusso sfonderà le fondamenta dei magazzini a sud.»',
          'In lontananza, verso @{p:' + ids.pSerenissa + '|Città di Serenissa}, un razzo verde salì lento sopra i tetti: il segnale concordato con @{c:' + ids.cLivia + '|Livia Contarini} che le stampe erano ormai nelle mani del Consiglio.',
        ],
      },
      {
        id: ids.s32,
        parentId: ids.part3,
        order: 1,
        title: '8. La prova dell’acqua',
        status: 'idea',
        label: 'terracotta',
        povId: ids.cMatteo,
        placeId: ids.pArsenale,
        synopsis: 'Matteo sacrifica la carta originale per guidare le barche di soccorso attraverso i bassifondi.',
        lines: [
          'Quando Matteo raggiunse la @{p:' + ids.pArsenale + '|Darsena Vecchia} con la barca carica di fanali, @{c:' + ids.cVittore + '|Vittore Malipiero} cercò ancora di far valere l’ordine di sequestro, ma nessuno dei rematori rimasti sul molo gli ubbidì. L’acqua lambiva già le soglie dei magazzini.',
          '«Dateci le rotte buone, maestro!» gridò un capobarca accanto a @{c:' + ids.cSorina + '|Sorina Dalle Ore}.',
          'Matteo staccò i fogli della propria carta madre e li divise tra i cinque timonieri perché ciascuno potesse leggere i canali sicuri sotto la pioggia, rinunciando per sempre all’unica copia completa del suo lavoro di dieci anni.',
        ],
      },
      {
        id: ids.s33,
        parentId: ids.part3,
        order: 2,
        title: '9. Carte asciutte',
        status: 'idea',
        label: 'salvia',
        povId: ids.cLivia,
        placeId: ids.pArchivio,
        synopsis: 'A marea calata, Livia e Matteo ricostruiscono l’archivio aperto alla città.',
        lines: [
          'Tre giorni dopo la tempesta, il sole freddo di novembre disegnava rettangoli netti sul pavimento dell’@{p:' + ids.pArchivio + '|Archivio dei Portolani}. @{c:' + ids.cLivia + '|Livia Contarini} appese ad asciugare gli ultimi fogli salvati dall’acqua mentre @{c:' + ids.cMatteo + '|Matteo Bellini} posava sul leggio un quaderno bianco ancora intonso.',
          '«Ricomincerete da capo?» domandò lei.',
          '«No» rispose Matteo intingendo la penna. «Questa volta non disegnerò una mappa segreta. La stampiamo insieme.»',
        ],
      },
    ];

    const createdDocs: Doc[] = [];
    for (const s of scenesSpec) {
      const content = paragraphsDoc(s.lines, ids);
      const text = jsonToPlain(content);
      const doc: Doc = {
        id: s.id,
        projectId: project.id,
        parentId: s.parentId,
        kind: 'scena',
        order: s.order,
        title: s.title,
        status: s.status,
        label: s.label,
        povId: s.povId,
        placeId: s.placeId,
        mode: null,
        synopsis: s.synopsis,
        content,
        text,
        wordCount: countWords(text),
        updatedAt: now - s.order * 1800000,
      };
      createdDocs.push(doc);
      await put('docs', doc);
    }

    // Timeline events (10 linked across 3 lanes)
    const eventsSpec: Array<Omit<TimelineEvent, 'projectId'>> = [
      {
        id: ids.e1,
        laneId: ids.lMain,
        title: 'Marea anomala sui gradini',
        description: 'Matteo misura il superamento della tacca storica del 1742 e riceve la convocazione.',
        dateLabel: '12 ottobre · Alba',
        position: 55,
        duration: 50,
        docIds: [ids.s11],
        characterIds: [ids.cMatteo, ids.cLivia],
        placeId: ids.pSerenissa,
        color: 'terracotta',
      },
      {
        id: ids.e2,
        laneId: ids.lDebt,
        title: 'Acquisto delle cambiali',
        description: 'Vittore rileva il debito di trecento ducati per ricattare il cartografo.',
        dateLabel: '12 ottobre · Pomeriggio',
        position: 120,
        duration: 60,
        docIds: [ids.s12],
        characterIds: [ids.cVittore, ids.cSorina, ids.cMatteo],
        placeId: ids.pFanale,
        color: 'ottone',
      },
      {
        id: ids.e3,
        laneId: ids.lLivia,
        title: 'Scoperta della ricevuta in Archivio',
        description: 'Livia trova la firma di Elena Malipiero tra i registri spostati.',
        dateLabel: '13 ottobre · Notte',
        position: 210,
        duration: 55,
        docIds: [ids.s13],
        characterIds: [ids.cLivia, ids.cElena],
        placeId: ids.pArchivio,
        color: 'salvia',
      },
      {
        id: ids.e4,
        laneId: ids.lMain,
        title: 'Fuga verso l’Isola della Torba',
        description: 'Matteo raggiunge il faro nella nebbia per salvare la carta madre.',
        dateLabel: '14 ottobre · Notte',
        position: 310,
        duration: 65,
        docIds: [ids.s21],
        characterIds: [ids.cMatteo, ids.cGiacomo],
        placeId: ids.pTorba,
        color: 'blu-inchiostro',
      },
      {
        id: ids.e5,
        laneId: ids.lLivia,
        title: 'Accordo segreto in Darsena',
        description: 'Elena finanzia la stampa clandestina delle cinque copie dei portolani.',
        dateLabel: '15 ottobre · Sera',
        position: 440,
        duration: 60,
        docIds: [ids.s22],
        characterIds: [ids.cLivia, ids.cElena],
        placeId: ids.pArsenale,
        color: 'rosa-antico',
      },
      {
        id: ids.e6,
        laneId: ids.lDebt,
        title: 'Blocco delle catene navali',
        description: 'Vittore fa chiudere i passaggi e mette in mora i crediti di Matteo.',
        dateLabel: '15 ottobre · Mezzanotte',
        position: 520,
        duration: 60,
        docIds: [ids.s23],
        characterIds: [ids.cVittore],
        placeId: ids.pSerenissa,
        color: 'terracotta',
      },
      {
        id: ids.e7,
        laneId: ids.lMain,
        title: 'Scirocco e isolamento del faro',
        description: 'La grande marea sale oltre ogni previsione e isola la Torba.',
        dateLabel: '17 ottobre · Ore 04:00',
        position: 690,
        duration: 70,
        docIds: [ids.s31],
        characterIds: [ids.cMatteo, ids.cGiacomo],
        placeId: ids.pFaro,
        color: 'ottone',
      },
      {
        id: ids.e8,
        laneId: ids.lLivia,
        title: 'Consegna delle copie in Consiglio',
        description: 'Livia accende il segnale verde dopo aver depositato i fogli all’Avogaria.',
        dateLabel: '17 ottobre · Alba',
        position: 760,
        duration: 50,
        docIds: [ids.s31],
        characterIds: [ids.cLivia, ids.cElena],
        placeId: ids.pSerenissa,
        color: 'salvia',
      },
      {
        id: ids.e9,
        laneId: ids.lMain,
        title: 'Divisione della carta madre',
        description: 'Matteo smembra l’unico esemplare della mappa per salvare le barche di soccorso.',
        dateLabel: '17 ottobre · Mattino',
        position: 865,
        duration: 65,
        docIds: [ids.s32],
        characterIds: [ids.cMatteo, ids.cVittore, ids.cSorina],
        placeId: ids.pArsenale,
        color: 'terracotta',
      },
      {
        id: ids.e10,
        laneId: ids.lMain,
        title: 'Riapertura dell’Archivio',
        description: 'Matteo e Livia progettano la prima edizione pubblica delle carte della laguna.',
        dateLabel: '20 ottobre',
        position: 945,
        duration: 50,
        docIds: [ids.s33],
        characterIds: [ids.cMatteo, ids.cLivia],
        placeId: ids.pArchivio,
        color: 'salvia',
      },
    ];

    for (const ev of eventsSpec) {
      await put('events', { ...ev, projectId: project.id });
    }

    // Marginalia notes (3)
    const notes: Note[] = [
      {
        id: crypto.randomUUID(),
        projectId: project.id,
        docId: ids.s11,
        text: 'Verificare l’anno esatto dell’acqua alta storica del Settecento prima della stesura finale.',
        color: 'ottone',
        anchorText: 'tacca del 1742',
        createdAt: now - 500000,
      },
      {
        id: crypto.randomUUID(),
        projectId: project.id,
        docId: ids.s11,
        text: 'Rendere ancora più asciutto lo scambio con Livia: la tensione deve passare nei gesti.',
        color: 'salvia',
        anchorText: 'Passate dal torchio dopo il suono della campana',
        createdAt: now - 400000,
      },
      {
        id: crypto.randomUUID(),
        projectId: project.id,
        docId: ids.s12,
        text: 'Ricordare che il debito di Matteo verrà ripreso nella scena 6.',
        color: 'terracotta',
        anchorText: 'Trecento ducati erano il prezzo esatto',
        createdAt: now - 300000,
      },
    ];
    for (const n of notes) await put('notes', n);

    // 1 Snapshot of scene 1 with earlier draft text
    const earlierContent = paragraphsDoc(
      [
        'La marea calava lenta sui gradini di pietra bianca di @{p:' +
          ids.pSerenissa +
          '|Città di Serenissa}. @{c:' +
          ids.cMatteo +
          '|Matteo Bellini} misurò due volte il segno verde con il suo regolo.',
        'Un uomo in mantello scuro gli si avvicinò dal ponte e gli lasciò una lettera senza sigillo. «Vi aspettano in palazzo prima di sera.»',
        'Matteo non rispose subito: guardò l’acqua torbida e capì che qualcosa stava cambiando in tutta la laguna.',
      ],
      ids
    );
    const earlierText = jsonToPlain(earlierContent);
    const snap: Snapshot = {
      id: crypto.randomUUID(),
      projectId: project.id,
      docId: ids.s11,
      label: 'Prima stesura · apertura breve',
      content: earlierContent,
      text: earlierText,
      wordCount: countWords(earlierText),
      createdAt: now - 86400000 * 2,
    };
    await put('snapshots', snap);

    // Daily stats for last 5 days
    const totalWords = createdDocs.reduce((a, d) => a + d.wordCount, 0);
    for (let i = 4; i >= 0; i--) {
      const d = new Date(now - i * 86400000);
      const iso = todayISO(d);
      const base = Math.max(0, totalWords - (i + 1) * 180);
      const stat: DailyStat = {
        id: `${project.id}:${iso}`,
        projectId: project.id,
        date: iso,
        startWords: base,
        endWords: i === 0 ? totalWords : base + 210,
      };
      await put('dailyStats', stat);
    }
  }

  // ============================================================================
  // 2. SCENEGGIATURA: "Ultima corsa"
  // ============================================================================
  {
    const ids = makeIds([
      'proj',
      'part1',
      'sc1',
      'sc2',
      'cClara',
      'cEdoardo',
      'cControllore',
      'pTram',
      'pCapolinea',
      'lMain',
    ]);
    const project: Project = {
      id: ids.proj,
      type: 'sceneggiatura',
      title: 'Ultima corsa',
      subtitle: 'Cortometraggio notturno',
      author: 'Studio Dimostrativo',
      wordGoal: 12000,
      dailyGoal: 400,
      createdAt: now - 86400000 * 6,
      updatedAt: now - 86400000,
      lastOpenedAt: now - 86400000,
      structureTemplate: 'tre-atti',
      lanes: [{ id: ids.lMain, name: 'Linea temporale', color: 'terracotta' }],
      dropCap: false,
    };
    await put('projects', project);
    createdIds.push(project.id);

    await put('characters', {
      id: ids.cClara,
      projectId: project.id,
      name: 'CLARA',
      role: 'Violinista di ritorno da una prova',
      archetype: 'Eroe',
      desire: 'Riconsegnare una custodia scambiata per errore prima della partenza del treno delle sei.',
      flaw: 'Evita il confronto diretto.',
      arc: 'Decide di scendere alla fermata sbagliata per aiutare Edoardo.',
      physical: 'Cappotto cammello, sciarpa annodata male.',
      psychology: 'Attenta ai dettagli sonori.',
      notes: '',
      portrait: null,
      sigilColor: 'terracotta',
      relations: [],
      createdAt: now - 3000,
    });
    await put('characters', {
      id: ids.cEdoardo,
      projectId: project.id,
      name: 'EDOARDO',
      role: 'Orologiaio pensionato',
      archetype: 'Mentore',
      desire: 'Trovare chi ha lasciato il pacchetto sul sedile del tram 19.',
      flaw: 'Si perde nei ricordi.',
      arc: 'Riconosce che il tempo perso può ancora servire a qualcun altro.',
      physical: 'Occhiali a mezzaluna, borsa di cuoio consunta.',
      psychology: 'Calmo, osservatore.',
      notes: '',
      portrait: null,
      sigilColor: 'ottone',
      relations: [],
      createdAt: now - 2000,
    });
    await put('characters', {
      id: ids.cControllore,
      projectId: project.id,
      name: 'MANOVRATORE',
      role: 'Conducente del turno notturno',
      archetype: 'Guardiano della soglia',
      desire: 'Chiudere la linea in orario.',
      flaw: 'Poca pazienza.',
      arc: 'Concede tre minuti extra al capolinea.',
      physical: 'Berretto blu, termo in acciaio.',
      psychology: 'Pratico.',
      notes: '',
      portrait: null,
      sigilColor: 'salvia',
      relations: [],
      createdAt: now - 1000,
    });

    await put('places', {
      id: ids.pTram,
      projectId: project.id,
      name: 'Tram linea 19',
      kind: 'Vettura storica',
      parentId: null,
      sights: 'Vetri appannati, sedili in legno lucido, lampade gialle.',
      smells: 'Pioggia sui cappotti, metallo riscaldato.',
      sounds: 'Scintilla sul cavo elettrico, scampanellio di fermata.',
      atmosphere: 'Intima e sospesa.',
      climate: 'Pioggia leggera fuori.',
      notes: '',
      image: null,
      createdAt: now - 2000,
    });
    await put('places', {
      id: ids.pCapolinea,
      projectId: project.id,
      name: 'Capolinea Nord',
      kind: 'Piazzale alberato',
      parentId: null,
      sights: 'Binario circolare, pensilina in ghisa verde.',
      smells: 'Asfalto bagnato, tigli.',
      sounds: 'Silenzio rotto dai freni ad aria.',
      atmosphere: 'Deserta.',
      climate: 'Umido.',
      notes: '',
      image: null,
      createdAt: now - 1500,
    });

    await put('docs', {
      id: ids.part1,
      projectId: project.id,
      parentId: null,
      kind: 'parte',
      order: 0,
      title: 'Atto Unico',
      status: 'bozza',
      label: null,
      povId: null,
      placeId: null,
      mode: null,
      synopsis: '',
      content: null,
      text: '',
      wordCount: 0,
      updatedAt: now,
    });

    const sc1Content: JSONContent = {
      type: 'doc',
      content: [
        spNode('sceneHeading', 'INT. TRAM LINEA 19 — NOTTE', ids),
        spNode(
          'action',
          'Pioggia sottile sui finestrini. La vettura sobbalza lungo i viali deserti. @{c:' +
            ids.cClara +
            '|CLARA} stringe sulle ginocchia una custodia nera che ha un’etichetta staccata a metà.',
          ids
        ),
        spNode('character', 'EDOARDO', ids),
        spNode('parenthetical', 'indicando la serratura', ids),
        spNode(
          'dialogue',
          'Quella non è una chiusura moderna. È un ottone di trent’anni fa, lo riconosco dal ribattino.',
          ids
        ),
        spNode('character', 'CLARA', ids),
        spNode(
          'dialogue',
          'Non l’ho presa io. L’ho trovata qui quando sono salita a Porta Venezia.',
          ids
        ),
        spNode(
          'action',
          'Il tram frena davanti a un semaforo rosso. Nel riflesso del vetro appannato entrambi osservano il @{c:' +
            ids.cControllore +
            '|MANOVRATORE} controllare l’orologio da polso.',
          ids
        ),
        spNode('transition', 'STACCO SU:', ids),
      ],
    };

    const sc2Content: JSONContent = {
      type: 'doc',
      content: [
        spNode('sceneHeading', 'EST. CAPOLINEA NORD — NOTTE', ids),
        spNode(
          'action',
          'Le porte si aprono con un soffio d’aria compressa. La pensilina in ghisa di @{p:' +
            ids.pCapolinea +
            '|Capolinea Nord} luccica sotto un solo lampione.',
          ids
        ),
        spNode('character', 'MANOVRATORE', ids),
        spNode(
          'dialogue',
          'Ultima fermata, signori. Ripartiamo tra cinque minuti verso il deposito.',
          ids
        ),
        spNode('character', 'EDOARDO', ids),
        spNode(
          'dialogue',
          'Ce ne bastano tre per guardare dentro.',
          ids
        ),
      ],
    };

    for (const [idx, title, content, placeId] of [
      [0, 'Scena 1 · Vettura 19', sc1Content, ids.pTram] as const,
      [1, 'Scena 2 · Il capolinea', sc2Content, ids.pCapolinea] as const,
    ]) {
      const text = jsonToPlain(content);
      await put('docs', {
        id: idx === 0 ? ids.sc1 : ids.sc2,
        projectId: project.id,
        parentId: ids.part1,
        kind: 'scena',
        order: idx,
        title,
        status: idx === 0 ? 'revisione' : 'bozza',
        label: idx === 0 ? 'terracotta' : 'ottone',
        povId: null,
        placeId,
        mode: null,
        synopsis: '',
        content,
        text,
        wordCount: countWords(text),
        updatedAt: now - idx * 3600000,
      });
    }
  }

  // ============================================================================
  // 3. POESIA: "Quaderno di sale"
  // ============================================================================
  {
    const ids = makeIds(['proj', 'part1', 'p1', 'p2', 'p3', 'p4']);
    const project: Project = {
      id: ids.proj,
      type: 'poesia',
      title: 'Quaderno di sale',
      subtitle: 'Venti versi sulla bassa marea',
      author: 'Studio Dimostrativo',
      wordGoal: 3000,
      dailyGoal: 150,
      createdAt: now - 86400000 * 10,
      updatedAt: now - 86400000 * 3,
      lastOpenedAt: now - 86400000 * 3,
      structureTemplate: 'libera',
      lanes: [{ id: crypto.randomUUID(), name: 'Sequenza', color: 'salvia' }],
      dropCap: false,
      poetryAlign: 'center',
    };
    await put('projects', project);
    createdIds.push(project.id);

    await put('docs', {
      id: ids.part1,
      projectId: project.id,
      parentId: null,
      kind: 'parte',
      order: 0,
      title: 'Prima sezione · Litorale',
      status: 'definitivo',
      label: null,
      povId: null,
      placeId: null,
      mode: null,
      synopsis: '',
      content: null,
      text: '',
      wordCount: 0,
      updatedAt: now,
    });

    const poems: Array<{
      id: string;
      title: string;
      status: Doc['status'];
      lines: string[];
    }> = [
      {
        id: ids.p1,
        title: 'Sull’argine d’inverno (Endecasillabi ABAB)',
        status: 'definitivo',
        lines: [
          'Nel mezzo del cammin di nostra vita',
          's’apre la nebbia chiara sopra il mare',
          'e resta sulla pietra la ferita',
          'di ciò che il vento lento sa portare.',
          '',
          'S’accende un lume basso tra le sponde',
          'mentre la barca posa nel canneto',
          'e l’ora quieta scivola sull’onde',
          'custode d’ogni vecchio tuo segreto.',
        ],
      },
      {
        id: ids.p2,
        title: 'Litania del legno (Verso libero)',
        status: 'revisione',
        lines: [
          'Legno di rovere lungo il canale,',
          'legno che beve il sale della sera,',
          'ogni palo ricorda una stagione',
          'e il nome della barca che passava.',
          '',
          'Resta il silenzio bianco sulla riva,',
          'resta il respiro lento della bruma',
          'finché la luce tocca la finestra.',
        ],
      },
      {
        id: ids.p3,
        title: 'Vetro molato',
        status: 'bozza',
        lines: [
          'Taglia la luce in sette fili d’oro',
          'la lente ferma in cima alla scogliera;',
          'non chiede nulla al vento né al lavoro',
          'dell’onda che s’abbatte a primavera.',
        ],
      },
      {
        id: ids.p4,
        title: 'Appunto per l’alba',
        status: 'idea',
        lines: [
          'Prima del passo s’ode la risacca,',
          'poi l’ombra lunga lascia il davanzale.',
        ],
      },
    ];

    for (let i = 0; i < poems.length; i++) {
      const pm = poems[i];
      const content = paragraphsDoc(pm.lines, ids);
      const text = jsonToPlain(content);
      await put('docs', {
        id: pm.id,
        projectId: project.id,
        parentId: ids.part1,
        kind: 'scena',
        order: i,
        title: pm.title,
        status: pm.status,
        label: i === 0 ? 'salvia' : 'ottone',
        povId: null,
        placeId: null,
        mode: null,
        synopsis: '',
        content,
        text,
        wordCount: countWords(text),
        updatedAt: now - i * 86400000,
      });
    }
  }

  // Ensure DB write is settled
  await getDb();
  return createdIds;
}
