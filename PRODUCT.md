# PRODUCT.md — Atelier Scriptum

## Scopo e identità
**Atelier Scriptum** è uno studio letterario personale, interamente in italiano, progettato per scrivere, progettare e organizzare **Romanzi**, **Sceneggiature** e **Componimenti / Raccolte poetiche** in un unico ambiente continuo.

## Principi fondamentali
- **Zero AI integrata:** ogni funzione dell’applicazione è deterministica, pratica e pensata per l’artigianato umano della scrittura (statistiche lessicali, conteggio sillabico e rime, stima pagine/minuti, ricerca e sostituzione, timer sprint, grafo interattivo).
- **Persistenza reale lato client:** tutti i manoscritti, le immagini (ridimensionate in locale), i personaggi, i luoghi, gli eventi della timeline, le note a margine e le istantanee vengono salvati automaticamente in **IndexedDB** (`atelier-scriptum` v1).
- **Portabilità e controllo dei dati:** esportazione e ripristino completo dell’archivio in formato `.json` (modalità *Unisci* o *Sostituisci*), esportazione dei singoli progetti in `.md`, `.txt`, `.json` e anteprima di stampa / PDF in formato **Libro** o **Copione**.
- **6 aree interconnesse per progetto:**
  1. **Manoscritto** (struttura riordinabile con drag & drop, editor adattivo per Romanzo / Sceneggiatura / Poesia, `@menzioni` cliccabili con ispettore laterale, Macchina da scrivere, Focus/Zen, Vista affiancata, Note a margine, Istantanee con confronto diff).
  2. **Timeline** (tracce multiple, drag & drop fluido, ridimensionamento durata, zoom, modelli strutturali visivi: *Timeline libera*, *3 Atti*, *Viaggio dell’Eroe*, *Save the Cat*).
  3. **Personaggi** (schede approfondite, ritratti o sigilli monogramma, matrice delle relazioni, backlink automatici).
  4. **Luoghi & Mondo** (atlante gerarchico con sottoluoghi, mappa sensoriale a 4 sensi, moodboard, backlink).
  5. **Bacheca & Grafo** (Bacheca indice riordinabile + Grafo SVG force-directed zoomabile e trascinabile).
  6. **Officina dello Scrittore** (Sprint Timer con conteggio parole nette, analisi stilistica deterministica con evidenziamento ripetizioni/tic nel testo, Trova e sostituisci con Annulla).
