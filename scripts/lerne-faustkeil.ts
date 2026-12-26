/**
 * Übt ein kleines neuronales Netz auf die Umrissform eines Faustkeils ein und speichert einige Zwischenstände
 * für das Exponat „Tiefes Lernen“. Aufruf: node scripts/lerne-faustkeil.ts
 * Aufbau: 2 Eingaben, zwei Schichten mit je 10 Neuronen (tanh), 1 Ausgabe. Geübt wird mit Rückrechnung des Fehlers (Adam).
 */
import { writeFileSync } from 'node:fs';
import { zufall } from '../src/core/zufall.ts';

const GROESSE = [2, 10, 10, 1],
  RUNDEN = [0, 10, 40, 120, 300, 800, 2500, 8000],
  BEISPIELE = 260;
const z = zufall(20),
  normal = (): number => Math.sqrt(-2 * Math.log(z() + 1e-9)) * Math.cos(6.28318 * z());
/** Halbe Breite des Faustkeils auf der Höhe y, oben spitz, unten rund */
const breite = (y: number): number =>
  Math.abs(y) > 0.86
    ? 0
    : y > -0.25
      ? 0.6 * (1 - (y + 0.25) / 1.11) ** 0.72
      : 0.6 * Math.sqrt(Math.max(0, 1 - ((y + 0.25) / 0.61) ** 2));
const drin = (x: number, y: number): boolean => Math.abs(x) < breite(y);

const punkte: { x: number; y: number; ja: boolean }[] = [];
while (punkte.length < BEISPIELE) {
  const x = z() * 2 - 1,
    y = z() * 2 - 1,
    ja = drin(x, y);
  // Gleich viele Beispiele von beiden Sorten
  if (punkte.filter((p) => p.ja === ja).length < BEISPIELE / 2) punkte.push({ x, y, ja });
}
const w: number[][] = [],
  g: number[][] = [],
  m: number[][] = [],
  v: number[][] = [];
for (let s = 0; s < 3; s++) {
  const n = (GROESSE[s]! + 1) * GROESSE[s + 1]!;
  w.push(
    Array.from({ length: n }, (_, i) =>
      i % (GROESSE[s]! + 1) === GROESSE[s] ? normal() * 0.4 : normal() / Math.sqrt(GROESSE[s]!),
    ),
  );
  g.push(new Array<number>(n).fill(0));
  m.push(new Array<number>(n).fill(0));
  v.push(new Array<number>(n).fill(0));
}
function vorwaerts(x: number, y: number): number[][] {
  const a = [[x, y]];
  for (let s = 0; s < 3; s++)
    a.push(
      Array.from({ length: GROESSE[s + 1]! }, (_, k) => {
        const N = GROESSE[s]! + 1;
        let q = w[s]![k * N + N - 1]!;
        for (let i = 0; i < N - 1; i++) q += w[s]![k * N + i]! * a[s]![i]!;
        return s < 2 ? Math.tanh(q) : 1 / (1 + Math.exp(-q));
      }),
    );
  return a;
}
const staende: { runde: number; treffer: number; w: number[][] }[] = [];
for (let r = 0; r <= RUNDEN.at(-1)!; r++) {
  if (RUNDEN.includes(r)) {
    let ok = 0;
    for (let i = 0; i < 4000; i++) {
      const x = z() * 2 - 1,
        y = z() * 2 - 1;
      if (vorwaerts(x, y)[3]![0]! > 0.5 === drin(x, y)) ok++;
    }
    staende.push({ runde: r, treffer: ok / 40, w: w.map((q) => q.map((e) => Math.round(e * 100) / 100)) });
    console.log(r, (ok / 40).toFixed(1), '%');
  }
  for (const q of g) q.fill(0);
  for (const p of punkte) {
    const a = vorwaerts(p.x, p.y);
    let d = [a[3]![0]! - (p.ja ? 1 : 0)];
    for (let s = 2; s >= 0; s--) {
      const N = GROESSE[s]! + 1,
        zurueck = new Array<number>(N - 1).fill(0);
      d.forEach((f, k) => {
        for (let i = 0; i < N - 1; i++) {
          g[s]![k * N + i]! += (f * a[s]![i]!) / BEISPIELE;
          zurueck[i]! += f * w[s]![k * N + i]!;
        }
        g[s]![k * N + N - 1]! += f / BEISPIELE;
      });
      d = zurueck.map((f, i) => f * (1 - a[s]![i]! ** 2));
    }
  }
  const t = r + 1,
    lr = 0.012;
  w.forEach((q, s) =>
    q.forEach((_, i) => {
      m[s]![i] = 0.9 * m[s]![i]! + 0.1 * g[s]![i]!;
      v[s]![i] = 0.999 * v[s]![i]! + 0.001 * g[s]![i]! ** 2;
      q[i]! -= (lr * (m[s]![i]! / (1 - 0.9 ** t))) / (Math.sqrt(v[s]![i]! / (1 - 0.999 ** t)) + 1e-8);
    }),
  );
}
const kopf = `/** Von scripts/lerne-faustkeil.ts erzeugt: Zwischenstände eines Netzes mit 2, 10, 10 und 1 Neuronen, das die Form eines Faustkeils lernt. */\n`;
writeFileSync(
  new URL('../src/exponate/daten/faustkeilnetz.ts', import.meta.url),
  `${kopf}export interface Lernstand {\n  runde: number;\n  /** Anteil richtig erkannter Punkte in Prozent */\n  treffer: number;\n  /** Gewichte je Schicht, zeilenweise nach Zielneuron, der letzte Wert jeder Zeile ist die Schwelle */\n  w: readonly (readonly number[])[];\n}\nexport const BEISPIELE: readonly (readonly [x: number, y: number, faustkeil: 0 | 1])[] = ${JSON.stringify(punkte.map((p) => [+p.x.toFixed(2), +p.y.toFixed(2), p.ja ? 1 : 0]))};\nexport const LERNSTAENDE: readonly Lernstand[] = ${JSON.stringify(staende.map((s) => ({ ...s, treffer: +s.treffer.toFixed(1) })))};\n`,
);
