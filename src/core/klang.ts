import { useFeldbuch } from './feldbuch.ts';

/**
 * Kleine Geräusche, live erzeugt statt aus Dateien. Stumm, solange der Ton in den
 * Einstellungen aus ist (Voreinstellung).
 */
let ctx: AudioContext | null = null;
let rauschen: AudioBuffer | null = null;

function bereit(): AudioContext | null {
  if (!useFeldbuch.getState().einstellungen.ton) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (!rauschen) {
      rauschen = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = rauschen.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch {
    return null;
  }
}

function ton(
  c: AudioContext,
  f: number,
  dauer: number,
  laut: number,
  art: OscillatorType = 'sine',
  ab = 0,
  nach = f,
): void {
  const o = c.createOscillator(),
    g = c.createGain(),
    t = c.currentTime + ab;
  o.type = art;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, nach), t + dauer);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dauer + 0.02);
}
function rausch(c: AudioContext, f: number, q: number, dauer: number, laut: number, ab = 0): void {
  const s = c.createBufferSource(),
    b = c.createBiquadFilter(),
    g = c.createGain(),
    t = c.currentTime + ab;
  s.buffer = rauschen;
  s.loop = true;
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  g.gain.setValueAtTime(laut, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(b).connect(g).connect(c.destination);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dauer + 0.02);
}

export const KLAENGE = {
  /** heller Schlag auf Stein mit gelöstem Abschlag */
  abschlag: (c) => {
    rausch(c, 3200, 1.2, 0.06, 0.5);
    ton(c, 2350, 0.09, 0.12, 'triangle', 0, 1900);
    ton(c, 4100, 0.05, 0.07, 'sine', 0.01);
    rausch(c, 5200, 3, 0.05, 0.14, 0.24);
  },
  /** dumpfer Schlag ohne Bruch */
  dumpf: (c) => {
    rausch(c, 700, 1.4, 0.07, 0.5);
    ton(c, 210, 0.1, 0.22, 'sine', 0, 120);
  },
  bruch: (c) => {
    rausch(c, 1500, 0.8, 0.16, 0.6);
    ton(c, 420, 0.16, 0.2, 'triangle', 0, 180);
  },
  klick: (c) => rausch(c, 2400, 5, 0.025, 0.3),
  schalter: (c) => {
    rausch(c, 1800, 4, 0.02, 0.35);
    ton(c, 900, 0.03, 0.06, 'square');
  },
  gelungen: (c) => {
    ton(c, 660, 0.16, 0.07);
    ton(c, 990, 0.24, 0.06, 'sine', 0.1);
  },
  zisch: (c) => rausch(c, 3800, 0.6, 0.5, 0.18),
  tropfen: (c) => ton(c, 620, 0.09, 0.09, 'sine', 0, 1150),
  tick: (c) => rausch(c, 4200, 8, 0.014, 0.35),
  /** Schlitztrommel: die beiden Lippen */
  trommelHoch: (c) => {
    rausch(c, 1100, 1.4, 0.03, 0.22);
    ton(c, 322, 0.3, 0.2, 'sine', 0, 300);
    ton(c, 806, 0.09, 0.05);
  },
  trommelTief: (c) => {
    rausch(c, 700, 1.4, 0.035, 0.24);
    ton(c, 204, 0.42, 0.26, 'sine', 0, 188);
    ton(c, 520, 0.1, 0.05);
  },
  presse: (c) => {
    rausch(c, 420, 1.2, 0.18, 0.4);
    ton(c, 92, 0.2, 0.2, 'sine', 0.04, 60);
  },
} satisfies Record<string, (c: AudioContext) => void>;
export type Klang = keyof typeof KLAENGE;

export function klang(k: Klang): void {
  const c = bereit();
  if (c) KLAENGE[k](c);
}
/** Dauerton mit steuerbarer Tonhöhe, etwa für Morsezeichen; liefert die Stoppfunktion */
export function halteton(f = 640, laut = 0.08): () => void {
  const c = bereit();
  if (!c) return () => undefined;
  const o = c.createOscillator(),
    g = c.createGain();
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.exponentialRampToValueAtTime(laut, c.currentTime + 0.008);
  o.connect(g).connect(c.destination);
  o.start();
  return () => {
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setTargetAtTime(0.0001, c.currentTime, 0.008);
    o.stop(c.currentTime + 0.08);
  };
}
