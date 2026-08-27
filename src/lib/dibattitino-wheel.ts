/** Dibattitino — geometria e matematica della ruota.
 *
 *  Tutto qui dentro è puro e client-safe (nessun import di `db`): lo usano sia il
 *  componente ruota nel browser sia i test. La logica di accesso ai dati sta in
 *  `@/lib/dibattitino` — i CLIENT component devono importare da QUESTO file per non
 *  trascinare PrismaClient nel bundle.
 *
 *  Convenzione angoli: 0° = ore 12 (dove sta la lancetta), positivo in senso orario.
 */

export const WHEEL_COLORS = ["lavender", "butter", "blush", "sage", "coral"] as const;
export type WheelColor = (typeof WHEEL_COLORS)[number];

/** Giri completi di una girata prima di fermarsi sullo spicchio scelto. */
export const SPIN_TURNS = 5;
/** Durata dell'animazione di girata (ms). Deve combaciare col CSS del componente. */
export const SPIN_MS = 4200;

const mod360 = (deg: number) => ((deg % 360) + 360) % 360;

/** Ampiezza in gradi di uno spicchio quando la ruota ha `count` argomenti. */
export function sliceAngle(count: number): number {
  return count > 0 ? 360 / count : 360;
}

/** Angolo del centro dello spicchio (0° = lancetta, orario). Con un solo
 *  argomento il "centro" è in alto: così l'unica etichetta resta dritta e leggibile. */
export function sliceCenter(index: number, count: number): number {
  if (count <= 0 || index < 0) return 0;
  if (count === 1) return 0;
  return (index + 0.5) * sliceAngle(count);
}

/** Colore pastello dello spicchio: ciclo sui 5 token del design system, con un
 *  salto quando l'ultimo spicchio finirebbe accanto al primo con lo stesso colore
 *  (succede per count ≡ 1 mod 5, es. 6 argomenti). */
export function sliceColor(index: number, count: number): WheelColor {
  const base = index % WHEEL_COLORS.length;
  const clashesWithFirst = count > 1 && index === count - 1 && base === 0;
  return WHEEL_COLORS[clashesWithFirst ? 2 : base];
}

/** Punto sulla circonferenza a `deg` gradi (0 = alto, orario). */
export function pointOnCircle(
  cx: number,
  cy: number,
  r: number,
  deg: number
): { x: number; y: number } {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/** Path SVG di uno spicchio (settore circolare). Con un solo argomento è il cerchio pieno. */
export function slicePath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const sweep = endDeg - startDeg;
  const n = (v: number) => Number(v.toFixed(3));
  if (sweep >= 360) {
    // Cerchio pieno: due archi da 180°, il settore degenererebbe.
    return `M ${n(cx - r)} ${n(cy)} A ${n(r)} ${n(r)} 0 1 1 ${n(cx + r)} ${n(cy)} A ${n(r)} ${n(r)} 0 1 1 ${n(cx - r)} ${n(cy)} Z`;
  }
  const a = pointOnCircle(cx, cy, r, startDeg);
  const b = pointOnCircle(cx, cy, r, endDeg);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${n(cx)} ${n(cy)} L ${n(a.x)} ${n(a.y)} A ${n(r)} ${n(r)} 0 ${largeArc} 1 ${n(b.x)} ${n(b.y)} Z`;
}

/** Indice dello spicchio scelto a caso (`random` iniettabile per i test). */
export function pickIndex(count: number, random: () => number = Math.random): number {
  if (count <= 0) return -1;
  return Math.min(count - 1, Math.floor(random() * count));
}

/** Scarto casuale dal centro dello spicchio, in frazione di spicchio (±0.4):
 *  la ruota non si ferma sempre esattamente al centro. */
export function randomJitter(random: () => number = Math.random): number {
  return random() * 0.8 - 0.4;
}

/** Rotazione finale (in gradi, assoluta e sempre crescente) che porta lo spicchio
 *  `index` sotto la lancetta dopo `turns` giri. `current` è la rotazione attuale:
 *  l'animazione CSS interpola da lì, quindi il risultato non torna mai indietro. */
export function spinTarget(
  current: number,
  index: number,
  count: number,
  opts?: { turns?: number; jitter?: number }
): number {
  if (count <= 0 || index < 0) return current;
  const angle = sliceAngle(count);
  const turns = Math.max(1, opts?.turns ?? SPIN_TURNS);
  const jitter = Math.max(-0.4, Math.min(0.4, opts?.jitter ?? 0)) * angle;
  const aligned = -sliceCenter(index, count) + jitter;
  return current + turns * 360 + mod360(aligned - current);
}

/** Inverso di `spinTarget`: quale spicchio si trova sotto la lancetta. */
export function landedIndex(rotation: number, count: number): number {
  if (count <= 0) return -1;
  const angle = sliceAngle(count);
  return Math.floor(mod360(-rotation) / angle) % count;
}

/** Come stanno le etichette dentro gli spicchi, in base a quanti sono:
 *  - `tangential` (pochi spicchi): il testo segue il bordo, quindi l'argomento
 *    sotto la lancetta — quello che esce — si legge sempre dritto;
 *  - `radial` (spicchi stretti): il testo va dal bordo verso il centro, unico modo
 *    per starci dentro;
 *  - `null`: troppi spicchi, restano solo i colori (il risultato lo dice il popup).
 */
export type LabelLayout = {
  mode: "tangential" | "radial";
  fontSize: number;
  maxChars: number;
};

const TANGENTIAL_MAX_CHARS = [26, 26, 26, 24, 22, 19, 16];

export function labelLayout(count: number): LabelLayout | null {
  if (count <= 0 || count > 24) return null;
  if (count <= 6)
    return {
      mode: "tangential",
      fontSize: count <= 4 ? 19 : 17,
      maxChars: TANGENTIAL_MAX_CHARS[count],
    };
  if (count <= 10) return { mode: "radial", fontSize: 15, maxChars: 13 };
  if (count <= 16) return { mode: "radial", fontSize: 13, maxChars: 12 };
  return { mode: "radial", fontSize: 11, maxChars: 15 };
}

/** Con troppi spicchi le etichette diventano illeggibili: sotto questa soglia
 *  la ruota mostra i testi, sopra resta solo il colore. */
export function showsLabels(count: number): boolean {
  return labelLayout(count) !== null;
}

/** Etichetta accorciata per stare nello spicchio: più argomenti = meno spazio. */
export function labelFor(text: string, count: number): string {
  const max = labelLayout(count)?.maxChars ?? 0;
  if (max <= 0 || text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + "…";
}

/** Lunghezza massima di un argomento (anche lato server). */
export const TOPIC_MAX_LENGTH = 140;

/** Testo del campo "aggiungi" → lista di argomenti: una riga = un argomento,
 *  così si può incollare un elenco. Spazi normalizzati, vuoti e doppioni scartati. */
export function parseTopicInput(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const text = line.replace(/\s+/g, " ").trim().slice(0, TOPIC_MAX_LENGTH);
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}
