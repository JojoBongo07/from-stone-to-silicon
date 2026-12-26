import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react';
import { epochen, epochenfarbe } from '../content/data.ts';
import { ruhe } from '../app/umwelt.ts';
import { SchliffZeichner, type SchliffZustand } from './zeichner.ts';

export interface SchliffGriff {
  /** Stellung der Polarisatoren (Bogenmaß), sanft angefahren */
  drehe(phi: number): void;
}

interface Props {
  kanten: Float32Array;
  hochkant?: boolean;
  /** Korngröße relativ zur Fläche; ohne Angabe aus der Flächengröße */
  skala?: number;
  /** hervorgehobene Schicht */
  aktiv?: number | null;
  /** Eine einmalige Drehung der Polarisatoren beim Erscheinen */
  auftakt?: boolean;
  wellen?: number;
  className?: string;
  griff?: Ref<SchliffGriff>;
}

const RUHESTELLUNG = 0.3;

export function Duennschliff({
  kanten,
  hochkant = false,
  skala,
  aktiv = null,
  auftakt,
  wellen = 1,
  className,
  griff,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ersatz, setErsatz] = useState(false);
  const motor = useRef<{ ziel: (z: Partial<Ziel>) => void } | null>(null);
  const anfang = useRef({ kanten, hochkant, skala, aktiv, auftakt, wellen });

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const zeichner = SchliffZeichner.erstelle(c);
    if (!zeichner) {
      setErsatz(true);
      return;
    }
    const a = anfang.current;
    const ist: SchliffZustand = {
      kanten: Float32Array.from(a.kanten),
      phi: a.auftakt && !ruhe() ? RUHESTELLUNG - 0.62 : RUHESTELLUNG,
      hochkant: a.hochkant,
      skala: 1,
      hell: new Float32Array(17).fill(1),
      wellen: a.wellen,
    };
    const ziel: Ziel = {
      kanten: a.kanten,
      phi: RUHESTELLUNG,
      aktiv: a.aktiv,
      hochkant: a.hochkant,
      skala: a.skala,
      wellen: a.wellen,
    };
    let raf = 0;
    let letzte = 0;
    let breite = 0;

    const schritt = (jetzt: number): void => {
      raf = 0;
      const dt = Math.min(0.05, letzte ? (jetzt - letzte) / 1000 : 0.016);
      letzte = jetzt;
      const sofort = ruhe();
      const f = (tempo: number): number => (sofort ? 1 : 1 - Math.exp(-dt * tempo));
      let unruhig = false;
      const zieh = (von: number, nach: number, k: number, eps: number): number => {
        const v = von + (nach - von) * k;
        if (Math.abs(nach - v) > eps) {
          unruhig = true;
          return v;
        }
        return nach;
      };
      ist.phi = zieh(ist.phi, ziel.phi, f(3.2), 0.002);
      for (let i = 0; i < 18; i++) ist.kanten[i] = zieh(ist.kanten[i]!, ziel.kanten[i]!, f(4.5), 0.0002);
      for (let i = 0; i < 17; i++) {
        const h = ziel.aktiv === null ? 1 : i === ziel.aktiv ? 1.25 : 0.42;
        ist.hell[i] = zieh(ist.hell[i]!, h, f(11), 0.01);
      }
      ist.hochkant = ziel.hochkant;
      ist.wellen = ziel.wellen;
      ist.skala =
        (ziel.skala ?? Math.max(Math.min(c.clientWidth, c.clientHeight) / 900, 0.55)) *
        (c.width / Math.max(1, c.clientWidth));
      zeichner.zeichne(ist);
      if (unruhig) raf = requestAnimationFrame(schritt);
      else letzte = 0;
    };
    const anstoss = (): void => {
      if (!raf) raf = requestAnimationFrame(schritt);
    };
    motor.current = {
      ziel: (z) => {
        Object.assign(ziel, z);
        anstoss();
      },
    };
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      // Sehr große Flächen etwas gröber rechnen: Der Schliff ist Textur, keine Schrift
      const flaeche = c.clientWidth * c.clientHeight * dpr * dpr;
      const k = dpr * Math.min(1, Math.sqrt(2_600_000 / Math.max(1, flaeche)));
      const w = Math.max(1, Math.round(c.clientWidth * k));
      const h = Math.max(1, Math.round(c.clientHeight * k));
      if (w !== c.width || h !== c.height || breite === 0) {
        breite = w;
        c.width = w;
        c.height = h;
        anstoss();
      }
    });
    ro.observe(c);
    const verloren = (e: Event): void => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const wieder = (): void => {
      if (zeichner.baue()) anstoss();
    };
    c.addEventListener('webglcontextlost', verloren);
    c.addEventListener('webglcontextrestored', wieder);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      c.removeEventListener('webglcontextlost', verloren);
      c.removeEventListener('webglcontextrestored', wieder);
      motor.current = null;
      // Erst freigeben, wenn das Canvas wirklich entfernt wurde (StrictMode bindet kurz doppelt ein)
      setTimeout(() => !c.isConnected && zeichner.gibFrei(), 0);
    };
  }, []);

  useEffect(
    () => motor.current?.ziel({ kanten, hochkant, skala, aktiv, wellen }),
    [kanten, hochkant, skala, aktiv, wellen],
  );
  useImperativeHandle(
    griff,
    () => ({ drehe: (phi) => motor.current?.ziel({ phi: RUHESTELLUNG + phi }) }),
    [],
  );

  if (ersatz)
    return <div className={className} style={{ background: streifen(kanten, hochkant) } as CSSProperties} />;
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}

interface Ziel {
  kanten: Float32Array;
  phi: number;
  aktiv: number | null;
  hochkant: boolean;
  skala?: number;
  wellen: number;
}

/** Ersatz ohne WebGL: die Zeitfarben als Schichten */
function streifen(k: Float32Array, hochkant: boolean): string {
  const teile = epochen().map((e, i) => `${epochenfarbe(e.id).roh} ${k[i]! * 100}% ${k[i + 1]! * 100}%`);
  return `linear-gradient(${hochkant ? 'to top' : 'to right'}, ${teile.join(', ')})`;
}
