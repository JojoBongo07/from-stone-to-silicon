import * as THREE from 'three';
import type { EpochId } from '../content/vocab.ts';
import { tech } from '../content/data.ts';

/**
 * Exponate: zu jeder Technologie ein Modell. Die Dateien sind nach Epochen geteilt und werden
 * erst geladen, wenn ein Exponat gezeigt wird.
 */
export interface Exponat {
  gruppe: THREE.Object3D;
  /** Blickrichtung zur Kamera (wird normiert) */
  blick?: [number, number, number];
  /** Abstand relativ zur automatischen Einpassung; < 1 rückt näher heran */
  naehe?: number;
  /** Punkt, um den gedreht wird, relativ zur Mitte der Umhüllung */
  mitte?: [number, number, number];
  /** Bewegung des Modells; Rückgabe true = läuft weiter. `s` ist die Reglerstellung 0…1. */
  takt?: (dt: number, t: number, s: number) => boolean | void;
  /** Regler für auseinandergezogene oder bewegte Teile */
  regler?: { name: string; wert?: number; stelle: (s: number) => void };
  /** Läuft beim Öffnen von selbst */
  laeuft?: boolean;
  /** Steht das Modell nicht auf dem Boden, sondern schwebt (Satellit, Schaubild)? */
  schwebt?: boolean;
  /** Was das Modell vereinfacht */
  hinweis?: string;
}
/** `vorher` lädt Daten, die das Modell beim Bauen braucht */
export type Exponatbau = (() => Exponat) & { vorher?: () => Promise<unknown> };
export type Exponatdatei = { default: Record<string, Exponatbau> };

const dateien = import.meta.glob<Exponatdatei>([
  './[a-z]*.ts',
  '!./index.ts',
  '!./teile.ts',
  '!./stoffe.ts',
  '!./pferd.ts',
  '!./erdkugel.ts',
]);
const offen = new Map<EpochId, Promise<Exponatdatei>>();

function datei(e: EpochId): Promise<Exponatdatei> {
  let p = offen.get(e);
  if (!p) {
    const l = dateien[`./${e}.ts`];
    p = l ? l() : Promise.resolve({ default: {} });
    p.catch(() => offen.delete(e));
    offen.set(e, p);
  }
  return p;
}

/** Beschriftete Modelle zeichnen auf eine Leinwand; dafür müssen die Schriften schon da sein. */
let schriften: Promise<unknown> | undefined;
const ladeSchriften = (): Promise<unknown> =>
  (schriften ??= Promise.race([
    Promise.all(
      ["500 24px 'Geologica Variable'", "400 24px 'Literata Variable'"].map((f) =>
        document.fonts?.load(f, 'Aa1²½'),
      ),
    ),
    new Promise((r) => setTimeout(r, 1200)),
  ]).catch(() => undefined));

export async function ladeExponat(id: string): Promise<Exponatbau | undefined> {
  const t = tech(id);
  if (!t) return undefined;
  const [d] = await Promise.all([datei(t.epoche), ladeSchriften()]);
  const bau = d.default[id];
  await bau?.vorher?.();
  return bau;
}

/** Umhüllung eines Modells ohne unsichtbare Teile */
export function umhuellung(o: THREE.Object3D): THREE.Box3 {
  o.updateWorldMatrix(true, true);
  const b = new THREE.Box3();
  o.traverseVisible((x) => {
    if (x instanceof THREE.Mesh && !x.userData.unberuecksichtigt) b.expandByObject(x);
  });
  return b;
}
