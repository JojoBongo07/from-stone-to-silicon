import { useId, type ReactNode } from 'react';

export interface Reihe2 {
  p: readonly (readonly [number, number])[];
  /** gestrichelt = Vergleich */
  gestrichelt?: boolean;
  dick?: number;
  name?: string;
}
interface Props {
  label: string;
  reihen: readonly Reihe2[];
  x: [number, number];
  y: [number, number];
  /** Achsentitel */
  xName: string;
  yName: string;
  xMarken?: readonly (readonly [number, string])[];
  yMarken?: readonly (readonly [number, string])[];
  punkt?: readonly [number, number] | null;
  /** eigene Messungen als kleine Kreuze */
  punkte?: readonly (readonly [number, number])[];
  hoehe?: number;
  children?: ReactNode;
}
/** Kleines Kurvenbild für die Tafel: ruhige Achsen, direkte Beschriftung, aktueller Punkt */
export function Kurve({
  label,
  reihen,
  x,
  y,
  xName,
  yName,
  xMarken = [],
  yMarken = [],
  punkt,
  punkte = [],
  hoehe = 190,
  children,
}: Props) {
  const id = useId();
  const B = 400,
    L = 46,
    R = 12,
    O = 14,
    U = 34;
  const X = (v: number): number => L + ((v - x[0]) / (x[1] - x[0])) * (B - L - R);
  const Y = (v: number): number => hoehe - U - ((v - y[0]) / (y[1] - y[0])) * (hoehe - U - O);
  return (
    <svg
      viewBox={`0 0 ${B} ${hoehe}`}
      role="img"
      aria-label={label}
      style={{ width: '100%', background: 'var(--feld)', fontFamily: 'var(--schrift-anzeige)' }}
    >
      <clipPath id={id}>
        <rect x={L} y={O - 6} width={B - L - R + 4} height={hoehe - U - O + 8} />
      </clipPath>
      {yMarken.map(([v, t]) => (
        <g key={`y${v}`}>
          <line x1={L} x2={B - R} y1={Y(v)} y2={Y(v)} stroke="var(--linie)" />
          <text x={L - 6} y={Y(v) + 4} fontSize={12} textAnchor="end" fill="var(--fg-2)">
            {t}
          </text>
        </g>
      ))}
      {xMarken.map(([v, t]) => {
        // am rechten Rand bündig setzen, sonst wird eine lange Zahl abgeschnitten
        const rand = X(v) + t.length * 3.6 > B - 3;
        return (
          <text
            key={`x${v}`}
            x={rand ? B - 4 : X(v)}
            y={hoehe - U + 15}
            fontSize={12}
            textAnchor={rand ? 'end' : 'middle'}
            fill="var(--fg-2)"
          >
            {t}
          </text>
        );
      })}
      <line x1={L} x2={B - R} y1={hoehe - U} y2={hoehe - U} stroke="var(--fg-2)" />
      <text x={B - R} y={hoehe - 5} fontSize={12} textAnchor="end" fill="var(--fg-2)">
        {xName}
      </text>
      <text x={6} y={O - 1} fontSize={12} fill="var(--fg-2)">
        {yName}
      </text>
      <g clipPath={`url(#${id})`}>
        {reihen.map((r, i) => (
          <polyline
            key={i}
            points={r.p.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ')}
            fill="none"
            stroke={r.gestrichelt ? 'var(--fg-2)' : 'var(--fg)'}
            strokeWidth={r.dick ?? 2.2}
            strokeDasharray={r.gestrichelt ? '4 5' : undefined}
            strokeLinejoin="round"
          />
        ))}
        {punkte.map(([a, b], i) => (
          <path key={i} d={`M${X(a) - 4} ${Y(b) - 4}l8 8m0 -8l-8 8`} stroke="var(--fg)" strokeWidth={2} />
        ))}
        {children}
      </g>
      {reihen.map((r, i) => {
        const e = r.name && r.p[r.p.length - 1];
        return e ? (
          <text
            key={i}
            x={Math.min(X(e[0]), B - R - 4)}
            y={Math.max(O + 10, Y(e[1]) - 7)}
            fontSize={12}
            textAnchor="end"
            fill="var(--fg)"
          >
            {r.name}
          </text>
        ) : null;
      })}
      {punkt && (
        <circle
          cx={X(punkt[0])}
          cy={Y(punkt[1])}
          r={5.5}
          fill="var(--fg)"
          stroke="var(--feld)"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
