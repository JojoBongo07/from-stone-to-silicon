import type { Edge, TechCore } from '../content/types.ts';

export interface Vorschlag {
  id: string;
  /** gelesene Einträge, an die er anschließt, die stärksten zuerst */
  wegen: string[];
}
const GEWICHT: Record<Edge['typ'], number> = {
  technisch: 1,
  historisch: 0.8,
  parallel: 0.55,
  plausibel: 0.4,
};
/** Einstiege, solange noch nichts gelesen ist */
export const ANFANG = ['lomekwi', 'feuernutzung', 'ackerbau', 'rad', 'dampfmaschine', 'transistor'];

/**
 * Was als Nächstes lesenswert ist: Einträge, die an möglichst viel Gelesenes anschließen. Der Zähler wird
 * durch die Wurzel aus der Zahl aller Verbindungen geteilt, sonst gewönnen immer dieselben Knotenpunkte.
 */
export function vorschlaege(
  tech: readonly TechCore[],
  kanten: readonly Edge[],
  gelesen: ReadonlySet<string>,
  n = 3,
): Vorschlag[] {
  const da = new Map(tech.map((t) => [t.id, t]));
  if (![...gelesen].some((id) => da.has(id)))
    return ANFANG.filter((id) => da.has(id) && !gelesen.has(id))
      .slice(0, n)
      .map((id) => ({ id, wegen: [] }));
  const nah = new Map<string, { id: string; w: number }[]>(),
    grad = new Map<string, number>();
  for (const k of kanten) {
    const w = GEWICHT[k.typ];
    for (const [a, b] of [
      [k.a, k.b],
      [k.b, k.a],
    ] as const) {
      grad.set(a, (grad.get(a) ?? 0) + 1);
      if (gelesen.has(b) && !gelesen.has(a)) nah.set(a, [...(nah.get(a) ?? []), { id: b, w }]);
    }
  }
  const rang = [...nah]
    .filter(([id]) => da.has(id))
    .map(([id, l]) => ({
      id,
      wegen: l.sort((a, b) => b.w - a.w).map((x) => x.id),
      punkte: l.reduce((s, x) => s + x.w, 0) / Math.sqrt(grad.get(id)!) + da.get(id)!.gewicht * 0.25,
    }))
    .sort((a, b) => b.punkte - a.punkte || a.id.localeCompare(b.id));
  // Höchstens ein Vorschlag je Epoche, solange die Auswahl reicht
  const wahl: typeof rang = [],
    epochen = new Set<string>();
  for (const x of rang) {
    const e = da.get(x.id)!.epoche;
    if (epochen.has(e)) continue;
    epochen.add(e);
    wahl.push(x);
    if (wahl.length === n) break;
  }
  for (const x of rang) if (wahl.length < n && !wahl.includes(x)) wahl.push(x);
  const l: Vorschlag[] = wahl.map(({ id, wegen }) => ({ id, wegen: wegen.slice(0, 3) }));
  for (const id of ANFANG)
    if (l.length < n && da.has(id) && !gelesen.has(id) && !l.some((x) => x.id === id))
      l.push({ id, wegen: [] });
  return l;
}
