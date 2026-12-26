import { useEffect, useRef, type KeyboardEvent, type PointerEvent as RPE, type ReactNode } from 'react';
import { rahmenStil as s } from './rahmen.tsx';

/** Farben der Tischfläche; die Zeitfarbe kommt je Experiment dazu */
export const TISCH = {
  grund: '#1b2025',
  schatten: '#161a1e',
  feld: '#2a3138',
  feld2: '#333c44',
  linie: '#39424a',
  hell: '#5b6770',
  leise: '#a9b4b1',
  kreide: '#e4e8e5',
  weiss: '#ffffff',
} as const;
const SCHRIFT = "'Geologica Variable', 'Segoe UI', system-ui, sans-serif";

export interface Zeiger {
  art: 'ab' | 'zug' | 'auf' | 'schwebt' | 'raus';
  x: number;
  y: number;
  /** Maus oder Finger */
  maus: boolean;
}
export type Male = (c: CanvasRenderingContext2D, b: number, h: number, dt: number, t: number) => void;

interface Props {
  label: string;
  /** Zeichnet ein Bild. Läuft nach jedem Rendern und, solange `laeuft` gilt, fortlaufend. */
  male: Male;
  laeuft?: boolean;
  onZeiger?: (z: Zeiger, b: number, h: number) => void;
  /** Ziehen ist die Hauptbedienung: Der Finger rollt dann nicht die Seite */
  ziehen?: boolean;
  cursor?: string;
  tabIndex?: number;
  onKeyDown?: (e: KeyboardEvent<HTMLCanvasElement>) => void;
  children?: ReactNode;
}

/** Zeichenfläche auf dem Tisch für Experimente ohne 3D */
export function Flaeche({
  label,
  male,
  laeuft = false,
  onZeiger,
  ziehen,
  cursor,
  tabIndex,
  onKeyDown,
  children,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const zustand = useRef({ male, laeuft, raf: 0, zuletzt: 0, uhr: 0, b: 0, h: 0 });
  const schritt = useRef<(t: number) => void>(() => undefined);
  const anstoss = useRef(() => {
    const z = zustand.current;
    if (!z.raf && !document.hidden) z.raf = requestAnimationFrame(schritt.current);
  });
  useEffect(() => {
    const cv = ref.current!,
      c = cv.getContext('2d')!,
      z = zustand.current;
    schritt.current = (jetzt) => {
      z.raf = 0;
      const dt = z.zuletzt ? Math.min(0.05, (jetzt - z.zuletzt) / 1000) : 0;
      z.uhr += dt;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, z.b, z.h);
      if (z.b) z.male(c, z.b, z.h, dt, z.uhr);
      z.zuletzt = z.laeuft ? jetzt : 0;
      if (z.laeuft) anstoss.current();
    };
    const messe = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      z.b = cv.clientWidth;
      z.h = cv.clientHeight;
      cv.width = Math.round(z.b * dpr);
      cv.height = Math.round(z.h * dpr);
      cancelAnimationFrame(z.raf);
      z.raf = 0;
      schritt.current(performance.now());
    };
    const ro = new ResizeObserver(messe);
    ro.observe(cv);
    const wach = (): void => anstoss.current();
    document.addEventListener('visibilitychange', wach);
    void document.fonts?.ready.then(wach);
    return () => {
      ro.disconnect();
      document.removeEventListener('visibilitychange', wach);
      cancelAnimationFrame(z.raf);
      z.raf = 0;
      z.zuletzt = 0;
    };
  }, []);
  useEffect(() => {
    zustand.current.male = male;
    zustand.current.laeuft = laeuft;
    anstoss.current();
  });
  const zeige = (art: Zeiger['art']) => (e: RPE<HTMLCanvasElement>) => {
    if (!onZeiger) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (art === 'ab') e.currentTarget.setPointerCapture(e.pointerId);
    const gedrueckt = e.buttons > 0;
    onZeiger(
      {
        art: art === 'schwebt' && gedrueckt ? 'zug' : art,
        x: e.clientX - r.left,
        y: e.clientY - r.top,
        maus: e.pointerType === 'mouse',
      },
      r.width,
      r.height,
    );
  };
  return (
    <>
      <canvas
        ref={ref}
        className={s.leinwand}
        role="img"
        aria-label={label}
        tabIndex={tabIndex}
        onKeyDown={onKeyDown}
        style={{ cursor, touchAction: ziehen ? 'none' : 'pan-y' }}
        onPointerDown={zeige('ab')}
        onPointerMove={zeige('schwebt')}
        onPointerUp={zeige('auf')}
        onPointerCancel={zeige('auf')}
        onPointerLeave={zeige('raus')}
      />
      {children}
    </>
  );
}

/* ---- Zeichenhelfer ---- */
interface TextWahl {
  g?: number;
  farbe?: string;
  mitte?: boolean;
  rechts?: boolean;
  fett?: number;
  basis?: CanvasTextBaseline;
  /** dunkler Grund hinter der Schrift */
  grund?: string;
  /** Farbe eines schmalen Hofs um die Buchstaben, für Schrift über Zeichnungen */
  hof?: string;
}
export function schreib(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: TextWahl = {},
): number {
  const { g = 13, farbe = TISCH.kreide, fett = 440 } = w;
  c.font = `${fett} ${g}px ${SCHRIFT}`;
  c.textAlign = w.mitte ? 'center' : w.rechts ? 'right' : 'left';
  c.textBaseline = w.basis ?? 'middle';
  const b = c.measureText(text).width;
  if (w.grund) {
    c.fillStyle = w.grund;
    c.fillRect(x - (w.mitte ? b / 2 : w.rechts ? b : 0) - 5, y - g * 0.72, b + 10, g * 1.44);
  }
  if (w.hof) {
    c.strokeStyle = w.hof;
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.setLineDash([]);
    c.strokeText(text, x, y);
  }
  c.fillStyle = farbe;
  c.fillText(text, x, y);
  return b;
}
export function strich(
  c: CanvasRenderingContext2D,
  p: readonly (readonly [number, number])[],
  farbe: string,
  dick = 2,
  muster: number[] = [],
  zu = false,
): void {
  c.strokeStyle = farbe;
  c.lineWidth = dick;
  c.setLineDash(muster);
  c.lineJoin = 'round';
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (zu) c.closePath();
  c.stroke();
  c.setLineDash([]);
}
export function flaeche(
  c: CanvasRenderingContext2D,
  p: readonly (readonly [number, number])[],
  farbe: string,
): void {
  c.fillStyle = farbe;
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
export function scheibe(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  farbe: string | null,
  rand?: string,
  dick = 2,
): void {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (farbe) {
    c.fillStyle = farbe;
    c.fill();
  }
  if (rand) {
    c.strokeStyle = rand;
    c.lineWidth = dick;
    c.stroke();
  }
}
export function pfeil(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  farbe: string,
  dick = 2.5,
): void {
  const w = Math.atan2(y1 - y0, x1 - x0),
    l = Math.hypot(x1 - x0, y1 - y0);
  if (l < 2) return;
  const k = Math.min(l * 0.6, dick * 3.6);
  c.strokeStyle = c.fillStyle = farbe;
  c.lineWidth = dick;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1 - Math.cos(w) * k * 0.8, y1 - Math.sin(w) * k * 0.8);
  c.stroke();
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x1 - Math.cos(w - 0.42) * k, y1 - Math.sin(w - 0.42) * k);
  c.lineTo(x1 - Math.cos(w + 0.42) * k, y1 - Math.sin(w + 0.42) * k);
  c.closePath();
  c.fill();
}

/** Laufender Messschreiber auf der Tafel. `werte` wird vom Experiment fortlaufend gefüllt. */
export class Schreibspur {
  readonly n: number;
  readonly d: Float32Array;
  private i = 0;
  constructor(n = 240) {
    this.n = n;
    this.d = new Float32Array(n);
  }
  schreibe(v: number): void {
    this.d[this.i] = v;
    this.i = (this.i + 1) % this.n;
  }
  wert(k: number): number {
    return this.d[(this.i + k) % this.n]!;
  }
  leere(): void {
    this.d.fill(0);
  }
}
export function Schreiber({
  spur,
  max,
  label,
  einheit,
  hoehe = 120,
}: {
  spur: Schreibspur;
  max: number;
  label: string;
  einheit: string;
  hoehe?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!,
      c = cv.getContext('2d')!;
    let raf = 0;
    const male = (): void => {
      raf = requestAnimationFrame(male);
      const dpr = Math.min(window.devicePixelRatio || 1, 2),
        b = cv.clientWidth,
        h = cv.clientHeight;
      if (!b) return;
      if (cv.width !== Math.round(b * dpr)) {
        cv.width = Math.round(b * dpr);
        cv.height = Math.round(h * dpr);
      }
      const st = getComputedStyle(cv);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, b, h);
      c.strokeStyle = st.getPropertyValue('--linie');
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, h / 2);
      c.lineTo(b, h / 2);
      c.stroke();
      c.strokeStyle = st.color;
      c.lineWidth = 2;
      c.beginPath();
      for (let k = 0; k < spur.n; k++) {
        const y = h / 2 - (Math.max(-1.05, Math.min(1.05, spur.wert(k) / max)) * h) / 2.3;
        const x = (k / (spur.n - 1)) * b;
        if (k) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.stroke();
      c.fillStyle = st.getPropertyValue('--fg-2');
      c.font = `400 12px ${SCHRIFT}`;
      c.fillText(`+${max} ${einheit}`, 6, 14);
      c.fillText(`−${max} ${einheit}`, 6, h - 6);
    };
    male();
    return () => cancelAnimationFrame(raf);
  }, [spur, max, einheit]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      style={{
        display: 'block',
        width: '100%',
        height: hoehe,
        background: 'var(--feld)',
        color: 'var(--fg)',
      }}
    />
  );
}
