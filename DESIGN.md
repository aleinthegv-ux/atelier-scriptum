# DESIGN.md — Atelier Scriptum

## Direzione estetica
**"Antiquariato Leggero + Futurismo Editoriale"**: calore tattile di carta cotone, cuoio cammello e ottone anticato unito a pannelli flottanti in vetro satinato caldo (Liquid Glass caldo) e micro-interazioni a fisica morbida (`motion/react`).

## Token colore (`src/index.css`)
- **Tema diurno (`[data-theme="giorno"]`)**:
  - Sfondo principale (`--bg`): `#F6F2EA` (`246 242 234`)
  - Superfici secondarie / Sidebar (`--surface`, `--surface-2`): `#ECE4D6`, `#E2D6C3`
  - Foglio carta editor (`--paper`): `#FBF8F2`
  - Testo primario (`--ink`): `#1F1B16`
  - Testo secondario (`--ink-2`): `#6E6256`
  - Accento primario (`--accent` / `--accent-strong`): `#B56733` / `#A0582A`
  - Accento secondario Ottone (`--brass`): `#9A7B3E`
  - Stato completo Salvia (`--sage`): `#4F6554`
  - Vetro satinato caldo (`.glass`): `rgba(246, 242, 234, 0.78)` con `backdrop-filter: blur(20px) saturate(140%)`, bordo `rgba(120, 92, 60, 0.16)` e riflesso speculare superiore.
- **Tema Studio Serale (`[data-theme="sera"]`)**:
  - Sfondo Legno Scuro / Espresso (`--bg`): `#191512` (`25 21 18`) con bagliore radiale ambra da lampada da scrivania
  - Superfici (`--surface`, `--surface-2`): `#221C17`, `#2B231D`
  - Testo pergamena (`--ink`, `--ink-2`): `#EDE4D5`, `#B3A693`
  - Accento ambra/ottone (`--accent`, `--brass`): `#C88A4B`, `#C8A05A`

## Tipografia (Google Fonts)
- **Titoli letterari** (`font-display`): `Cormorant Garamond` (`letter-spacing: -0.018em`, `text-wrap: balance`)
- **Prosa e Poesia** (`font-prose`): `Literata` (misura massima `66ch`, interlinea `1.76`)
- **Sceneggiatura** (`font-script`): `Courier Prime` (indentazioni cinematografiche standard)
- **Interfaccia UI** (`font-ui`): `Plus Jakarta Sans`
- **Contatori, timer e sillabe** (`font-mono`, `.tnum`): `JetBrains Mono` con `font-variant-numeric: tabular-nums`

## Componenti e fisica del moto
- `MotionConfig reducedMotion="user"` globale.
- Spring critici predefiniti (`bounce: 0`, `duration: 0.30–0.35s`); overshoot leggero (`bounce: 0.15`) riservato al rilascio del trascinamento su Timeline.
- Effetto **Spotlight** (`Spotlight.tsx`) con gradiente radiale ottone che segue il cursore sui dispositivi mouse sulle card della Scrivania, della Bacheca Indice e dei Personaggi.
- **Dock flottante** (`Dock.tsx`) con indicatore `layoutId` continuo, barra inferiore full-width su mobile (`<768px`) e riduzione a pillola discreta.
- Rispetto di `prefers-reduced-motion`, `prefers-reduced-transparency` e `prefers-contrast`.
