/**
 * Atmosphärische Dampfmaschine als einfaches Punktmodell: Dampfmasse im Zylinder, Wandtemperatur,
 * Kolbenweg. Der Unterschied zwischen Newcomen und Watt entsteht allein daraus, dass bei
 * Newcomen die Zylinderwand bei jedem Hub mitgekühlt und wieder aufgeheizt wird.
 */
export type Art = 'newcomen' | 'watt';
export const LUFT = 101_300;
const KESSEL = 115_000;
const A = 0.2,
  HUB = 1.5,
  TOT = 0.06;
/** Dampf nahe 100 °C: p = m · RT / V */
const RT = 461.5 * 373;
/** Wärmeinhalt der Wandschicht, die mitschwingt (J/K), und Verdampfungswärme (J/kg) */
const WAND = 20_000,
  L = 2.257e6;
const GESTAENGE = 4_000,
  MASSE = 4_000,
  DAEMPFUNG = 3_600;
const WASSER: Record<Art, number> = { newcomen: 8_000, watt: 9_500 };
/** kg Kohle je kg Dampf bei halbem Kesselwirkungsgrad */
const KOHLE = 2.6e6 / (0.5 * 29e6);
const HEIZWERT = 29e6;

export interface Lage {
  art: Art;
  /** Kolben: 0 unten, 1 oben */
  x: number;
  v: number;
  /** Dampf im Zylinder in kg */
  m: number;
  /** Zylinderwand in °C */
  wand: number;
  dampf: boolean;
  kalt: boolean;
  auto: boolean;
  huebe: number;
  /** seit dem letzten Rücksetzen */
  dampfmenge: number;
  arbeit: number;
  /** Druckverlauf des letzten Hubs für das Indikatordiagramm */
  spur: [number, number][];
  oben: boolean;
}
export const neu = (art: Art): Lage => ({
  art,
  x: 0,
  v: 0,
  m: (LUFT * A * TOT) / RT,
  wand: 60,
  dampf: false,
  kalt: false,
  auto: false,
  huebe: 0,
  dampfmenge: 0,
  arbeit: 0,
  spur: [],
  oben: false,
});

const raum = (z: Lage): number => A * (TOT + z.x * HUB);
export const druck = (z: Lage): number => (z.m * RT) / raum(z);

function schritt(z: Lage, dt: number): void {
  if (z.auto) {
    if (z.x >= 0.97 && !z.kalt) {
      z.dampf = false;
      z.kalt = true;
    } else if (z.x <= 0.03 && !z.dampf) {
      z.kalt = false;
      z.dampf = true;
    }
  }
  const p = druck(z);
  if (z.dampf) {
    const zu = Math.max(0, 4.5e-5 * (KESSEL - p)) * dt;
    z.m += zu;
    z.dampfmenge += zu;
    // An der kalten Wand schlägt sich Dampf nieder, bis sie heiß ist
    const nieder = Math.min(z.m * 0.5, 0.0074 * Math.max(0, 100 - z.wand) * dt);
    z.m -= nieder;
    z.wand += (nieder * L) / WAND;
  }
  if (z.kalt) {
    const rest = z.art === 'watt' ? 12_000 : 24_000;
    const ziel = (rest * raum(z)) / RT;
    if (z.m > ziel) z.m += (ziel - z.m) * (1 - Math.exp(-7 * dt));
    if (z.art === 'newcomen') z.wand += (55 - z.wand) * (1 - Math.exp(-dt / 0.9));
  }
  // Watts Zylinder ist eingepackt und bleibt heiß; sonst kühlt er langsam aus
  z.wand -= (z.wand - 20) * dt * (z.art === 'watt' ? 0.0012 : 0.004);
  const q = druck(z);
  const last = WASSER[z.art];
  let f = -(LUFT - q) * A + GESTAENGE;
  // Wasser muss nur beim Abwärtsgang des Kolbens gehoben werden
  if (z.v < -1e-3 || (z.v <= 0 && f < 0)) f = z.v < -1e-3 ? f + last : Math.min(0, f + last);
  z.v += ((f - DAEMPFUNG * z.v) / MASSE) * dt;
  const x0 = z.x;
  z.x += (z.v * dt) / HUB;
  if (z.x >= 1) {
    z.x = 1;
    z.v = 0;
    z.oben = true;
  } else if (z.x <= 0) {
    z.x = 0;
    if (z.oben && z.v < 0) {
      z.huebe++;
      z.oben = false;
      z.spur.push([-1, 0]);
    }
    z.v = 0;
  }
  if (z.x < x0) z.arbeit += last * (x0 - z.x) * HUB;
}
export function laufe(z: Lage, dt: number): void {
  const n = Math.max(1, Math.ceil(dt / 0.002));
  for (let i = 0; i < n; i++) schritt(z, dt / n);
  const l = z.spur[z.spur.length - 1];
  const p = druck(z) / 1e5;
  if (!l || Math.abs(l[0] - z.x) + Math.abs(l[1] - p) > 0.012) z.spur.push([z.x, p]);
  if (z.spur.length > 700) z.spur.splice(0, z.spur.length - 700);
}
/** Kohle in Gramm, um 100 kg Wasser 10 m hoch zu heben */
export const kohle = (z: Lage): number | null =>
  z.arbeit > 3000 ? ((z.dampfmenge * KOHLE * 1000) / z.arbeit) * 100 * 9.81 * 10 : null;
export const wirkungsgrad = (z: Lage): number | null =>
  z.arbeit > 3000 ? z.arbeit / (z.dampfmenge * KOHLE * HEIZWERT) : null;
/** Der letzte vollständige Umlauf im Druck-Weg-Bild */
export function umlauf(z: Lage): [number, number][] {
  const marken = z.spur.flatMap(([x], i) => (x < 0 ? [i] : []));
  const a = marken.length > 1 ? marken[marken.length - 2]! + 1 : marken.length ? marken[0]! + 1 : 0;
  return z.spur.slice(a).filter(([x]) => x >= 0);
}
