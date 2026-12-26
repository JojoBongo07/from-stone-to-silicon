import { zufall } from '../../core/zufall.ts';
import { cx } from '../../ui/index.tsx';
import s from './tal.module.css';

/**
 * Handnegative wie an Höhlenwänden: Farbe rundum gesprüht, die Hand bleibt frei. Eine Zeichnung liegt
 * einmal im Dokument, alle Hände verweisen darauf.
 */
const HANDFLAECHE =
  'M15.6 35C14.6 27.6 18.4 25 24.2 25C31.2 25 35.2 27.6 34.8 35C34.4 42 31.6 47 30.2 58L18.6 58C17.6 48 16.4 42 15.6 35Z';
const FINGER: [number, number, number, number, number][] = [
  [19, 29, 14.6, 11.6, 5],
  [23.9, 28, 23, 7.6, 5.2],
  [28.7, 28.4, 31.2, 9.8, 5],
  [32.6, 30.6, 38.4, 17, 4.3],
  [18.4, 40, 7.4, 28.6, 5.4],
];
/** Unregelmäßiger Farbfleck um die Hand */
function fleck(seed: number): string {
  const z = zufall(seed),
    n = 26,
    p: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      r = 0.9 + z() * 0.17;
    p.push([24 + Math.cos(a) * 23.4 * r, 28 + Math.sin(a) * 27.4 * r]);
  }
  const m = (a: [number, number], b: [number, number]): string =>
    `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  return `M${m(p[n - 1]!, p[0]!)}${p.map((q, i) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${m(q, p[(i + 1) % n]!)}`).join('')}Z`;
}
const FLECKEN = [3, 8].map(fleck);

export function HandVorlagen() {
  return (
    <svg className={s.vorlagen} aria-hidden="true">
      <defs>
        <mask id="handmaske" maskUnits="userSpaceOnUse" x="-4" y="-4" width="56" height="64">
          <rect x="-4" y="-4" width="56" height="64" fill="#fff" />
          <path d={HANDFLAECHE} fill="#000" />
          {FINGER.map(([x1, y1, x2, y2, w]) => (
            <line
              key={x2}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#000"
              strokeWidth={w}
              strokeLinecap="round"
            />
          ))}
        </mask>
        {FLECKEN.map((d, i) => (
          <symbol key={i} id={`handnegativ-${i}`} viewBox="0 0 48 56">
            <path d={d} fill="currentColor" mask="url(#handmaske)" />
          </symbol>
        ))}
      </defs>
    </svg>
  );
}
export function Hand({ i = 0, leer, klein }: { i?: number; leer?: boolean; klein?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 56"
      className={cx(s.hand, leer && s.handLeer, klein && s.handKlein)}
      style={{ transform: `${i % 2 ? 'scaleX(-1) ' : ''}rotate(${((i * 37) % 13) - 6}deg)` }}
    >
      <use href={`#handnegativ-${i % 3 ? 0 : 1}`} />
    </svg>
  );
}
