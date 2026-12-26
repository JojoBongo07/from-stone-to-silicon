import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { alleTech, epochen, epochenfarbe } from '../../content/data.ts';
import type { TechCore } from '../../content/types.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href, navigate } from '../../core/router.ts';
import { datierung } from '../../core/time.ts';
import { zufall } from '../../core/zufall.ts';
import { mosaik } from './mosaik.ts';
import { txt } from './texte.ts';
import s from './feldbuch.module.css';

/** Alle Einträge als Körner eines Dünnschliffs. Gelesenes leuchtet in der Farbe seiner Zeit. */
export function Mosaik({ hochkant }: { hochkant: boolean }) {
  const t = txt.use();
  const gelesen = useFeldbuch((z) => z.gelesen),
    gemerkt = useFeldbuch((z) => z.gemerkt);
  const halter = useRef<HTMLDivElement>(null);
  const [b, setB] = useState(0);
  const [an, setAn] = useState<TechCore | null>(null);
  useEffect(() => {
    const o = new ResizeObserver(() => halter.current && setB(Math.round(halter.current.clientWidth)));
    if (halter.current) o.observe(halter.current);
    return () => o.disconnect();
  }, []);
  const h = hochkant ? 17 * 30 : Math.max(170, Math.min(270, b * 0.19));
  const koerner = useMemo(() => {
    if (!b) return [];
    const je = epochen().map((e) =>
        alleTech()
          .filter((x) => x.epoche === e.id)
          .sort((x, y) => x.jahr - y.jahr),
      ),
      z = zufall(99);
    return mosaik(
      je.map((l) => l.length),
      b,
      h,
      hochkant,
    ).map((k) => {
      const w = z();
      return {
        x: je[k.e]![k.i]!,
        d: `M${k.form.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`,
        an: `color-mix(in oklab, ${epochenfarbe(epochen()[k.e]!.id).flint} ${Math.round(100 - w * 30)}%, ${w > 0.5 ? '#ffffff' : '#12161a'})`,
        aus: `color-mix(in oklab, #2a3138 ${Math.round(100 - w * 55)}%, #1b2025)`,
      };
    });
  }, [b, h, hochkant]);
  const n = alleTech().length,
    g = alleTech().filter((x) => gelesen[x.id]).length;
  const finde = (e: PointerEvent | React.MouseEvent): TechCore | null => {
    const id = (e.target as Element).getAttribute('data-id');
    return id ? (koerner.find((k) => k.x.id === id)?.x ?? null) : null;
  };
  return (
    <figure className={s.mosaik}>
      <div ref={halter} style={{ height: h }}>
        {b > 0 && (
          <svg
            width={b}
            height={h}
            viewBox={`0 0 ${b} ${h}`}
            role="img"
            aria-label={t.mosaik(g, n)}
            onPointerMove={(e) => e.pointerType === 'mouse' && setAn(finde(e))}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setAn(null)}
            onClick={(e) => {
              const x = finde(e);
              // Mit dem Finger erst zeigen, dann öffnen
              if (
                x &&
                (an?.id === x.id || (e.nativeEvent as globalThis.PointerEvent).pointerType === 'mouse')
              )
                navigate(href('archiv', x.id));
              else setAn(x);
            }}
          >
            {koerner.map((k) => (
              <path key={k.x.id} data-id={k.x.id} d={k.d} fill={gelesen[k.x.id] ? k.an : k.aus} />
            ))}
            {koerner
              .filter((k) => gemerkt.includes(k.x.id) || an?.id === k.x.id)
              .map((k) => (
                <path key={`rand-${k.x.id}`} d={k.d} data-rand={an?.id === k.x.id ? 'an' : 'gemerkt'} />
              ))}
          </svg>
        )}
      </div>
      {!hochkant && (
        <ol aria-hidden="true">
          {epochen().map((e) => (
            <li key={e.id}>
              <span>{e.kuerzel}</span>
            </li>
          ))}
        </ol>
      )}
      <figcaption>
        {an ? (
          <a href={href('archiv', an.id)}>
            <strong>{an.name}</strong>, {datierung(an)}, {gelesen[an.id] ? t.gelesen : t.ungelesen}
          </a>
        ) : (
          t.mosaikHinweis
        )}
      </figcaption>
    </figure>
  );
}
