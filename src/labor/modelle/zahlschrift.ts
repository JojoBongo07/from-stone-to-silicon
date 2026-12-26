/** Eine Zahl in sieben Schriften: Stellen, Ziffern und wie viele Zeichen man dafür braucht */
export type SystemId = 'aegypten' | 'keil' | 'staebchen' | 'maya' | 'ziffern' | 'quipu' | 'binaer';
export interface Zahlsystem {
  id: SystemId;
  basis: number;
  /** Zeigt die Schrift eine leere Stelle mit einem eigenen Zeichen? */
  null: boolean;
  /** Braucht es überhaupt Stellen? Ägypten hat für jede Zehnerpotenz ein eigenes Zeichen */
  stellenwert: boolean;
}
/** Nach dem Alter der frühesten Zeugnisse */
export const SYSTEME: readonly Zahlsystem[] = [
  { id: 'aegypten', basis: 10, null: false, stellenwert: false },
  { id: 'keil', basis: 60, null: false, stellenwert: true },
  { id: 'staebchen', basis: 10, null: false, stellenwert: true },
  { id: 'maya', basis: 20, null: true, stellenwert: true },
  { id: 'ziffern', basis: 10, null: true, stellenwert: true },
  { id: 'quipu', basis: 10, null: false, stellenwert: true },
  { id: 'binaer', basis: 2, null: true, stellenwert: true },
];
export const HOECHSTE = 9999;
export const system = (id: SystemId): Zahlsystem => SYSTEME.find((s) => s.id === id)!;

export interface Stelle {
  /** Was eine Einheit an dieser Stelle wert ist */
  wert: number;
  ziffer: number;
}
/** Stellen von der höchsten zur niedrigsten, ohne führende leere Stellen, mindestens `wenigstens` viele */
export function stellen(id: SystemId, n: number, wenigstens = 1): Stelle[] {
  const { basis } = system(id),
    r: Stelle[] = [];
  for (let wert = 1, rest = n; rest > 0 || r.length < wenigstens; wert *= basis) {
    r.unshift({ wert, ziffer: rest % basis });
    rest = Math.floor(rest / basis);
  }
  return r;
}
/** Zeichen, Keile, Stäbchen oder Knoten für eine einzelne Ziffer */
export function zeichenFuer(id: SystemId, s: Stelle): number {
  const z = s.ziffer;
  if (id === 'aegypten') return z;
  if (id === 'keil') return Math.floor(z / 10) + (z % 10);
  if (id === 'staebchen') return z > 5 ? z - 4 : z;
  if (id === 'maya') return z ? Math.floor(z / 5) + (z % 5) : 1;
  // Einer werden mit einem einzigen langen Knoten geknüpft, höhere Stellen mit lauter einzelnen
  if (id === 'quipu') return s.wert === 1 ? Math.min(1, z) : z;
  return 1;
}
export const zeichen = (id: SystemId, n: number): number =>
  n ? stellen(id, n).reduce((a, s) => a + zeichenFuer(id, s), 0) : system(id).null ? 1 : 0;
/** Zahlen, die in Keilschrift ohne Zusammenhang genauso aussehen: gleiche Zeichen, nur um ganze Stellen verschoben */
export function kern60(n: number): number {
  let k = n;
  while (k && k % 60 === 0) k /= 60;
  return k;
}
/** Eine Zahl zum Lesen. Keilschrift meidet Zahlen, deren letzte Stelle leer ist, denn die sind nicht eindeutig */
export function raetsel(id: SystemId, z: () => number): number {
  const hoch = id === 'binaer' ? 63 : id === 'keil' ? 1500 : 999;
  for (;;) {
    const n = Math.floor(11 + z() * (hoch - 11));
    if (id !== 'keil' || n % 60) return n;
  }
}
