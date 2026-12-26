import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { epochenfarbe, tech } from '../../content/data.ts';
import { archivId } from '../../tal/auskunft.ts';
import { grenzen, schichtBei, zeichneKern } from '../../tal/kern.ts';
import { KOENNEN } from '../../tal/koennen.ts';
import { talTexte } from '../../tal/texte/index.ts';
import type { WeltId, Zustand } from '../../tal/typen.ts';
import s from './tal.module.css';

/** Farbe einer Fertigkeit = Farbe der Zeit, in der sie wirklich entstand */
export const farbeVon =
  (welt: WeltId) =>
  (k: number): string =>
    epochenfarbe(tech(archivId(welt, KOENNEN[k]!.id))!.epoche).flint;

/** Der Bohrkern des Tals als Streifen: links die erste Generation, rechts die jüngste */
export function Kern({ z, onWahl }: { z: Zustand; onWahl: (generation: number) => void }) {
  const t = talTexte.use(),
    { ui } = t;
  const ref = useRef<HTMLCanvasElement>(null);
  const [zeig, setZeig] = useState<{ i: number; x: number } | null>(null);
  const farbe = useMemo(() => farbeVon(z.welt), [z.welt]);
  const l = z.schichten;
  useEffect(() => {
    const el = ref.current!;
    const male = (): void => {
      const d = Math.min(2, window.devicePixelRatio || 1),
        b = el.clientWidth,
        h = el.clientHeight;
      if (!b) return;
      el.width = b * d;
      el.height = h * d;
      const c = el.getContext('2d')!;
      c.scale(d, d);
      zeichneKern(c, b, h, l, farbe);
    };
    male();
    const o = new ResizeObserver(male);
    o.observe(el);
    return () => o.disconnect();
  }, [l, farbe]);
  const bei = (e: PointerEvent): number => {
    const r = ref.current!.getBoundingClientRect();
    return schichtBei(l, (e.clientX - r.left) / r.width);
  };
  const g = zeig ? grenzen(l) : null;
  return (
    <div className={s.kern} data-fuss>
      <canvas
        ref={ref}
        role="img"
        aria-label={`${ui.bohrkern}. ${ui.bohrkernText(l.length)}`}
        onPointerMove={(e) => {
          if (l.length) setZeig({ i: bei(e), x: 0 });
        }}
        onPointerLeave={() => setZeig(null)}
        onClick={(e) => l.length && onWahl(bei(e as unknown as PointerEvent) + 1)}
      />
      {zeig && g && l[zeig.i] && (
        <>
          <i
            style={{ left: `${g[zeig.i]! * 100}%`, width: `${(g[zeig.i + 1]! - g[zeig.i]!) * 100}%` }}
            aria-hidden="true"
          />
          <p style={{ left: `${Math.min(82, Math.max(18, ((g[zeig.i]! + g[zeig.i + 1]!) / 2) * 100))}%` }}>
            {ui.schicht(zeig.i + 1, l[zeig.i]!.m)}
          </p>
        </>
      )}
    </div>
  );
}
