import { memo, useMemo, useState, type PointerEvent } from 'react';
import { regionName } from '../../content/data.ts';
import type { RegionId } from '../../content/vocab.ts';
import { cx } from '../../ui/index.tsx';
import type { Station } from './kartenbild.ts';
import { txt } from './texte.ts';
import s from './karte.module.css';

const FOLGE: readonly RegionId[] = [
  'ostafrika',
  'suedafrika',
  'westafrika',
  'nordafrika',
  'westasien',
  'zentralasien',
  'suedasien',
  'ostasien',
  'suedostasien',
  'ozeanien',
  'europa',
  'nordamerika',
  'mesoamerika',
  'suedamerika',
  'weltraum',
];

/** Eine Zeile je Weltregion auf derselben Zeitskala wie der Streifen darunter */
export function Regionen({
  stationen,
  zeigt,
  lage,
  wahl,
  onWahl,
}: {
  stationen: readonly Station[];
  zeigt: (p: Station) => boolean;
  lage: number;
  wahl: number | null;
  onWahl: (i: number) => void;
}) {
  const t = txt.use();
  const [unter, setUnter] = useState<number | null>(null);
  const zeilen = useMemo(
    () => FOLGE.map((r) => ({ r, l: stationen.filter((p) => p.region === r) })).filter((z) => z.l.length),
    [stationen],
  );
  const sicht = useMemo(() => new Set(stationen.filter(zeigt).map((p) => p.i)), [stationen, zeigt]);
  const nahe = (e: PointerEvent<HTMLDivElement>, l: readonly Station[]): number | null => {
    const r = e.currentTarget.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width;
    let best: number | null = null,
      weit = 16 / r.width;
    for (const p of l)
      if (sicht.has(p.i) && Math.abs(p.l - x) < weit) [best, weit] = [p.i, Math.abs(p.l - x)];
    return best;
  };
  const u = unter ?? wahl,
    p = u === null ? undefined : stationen[u];
  return (
    <div className={s.regionen} role="group" aria-label={t.regionenname}>
      {zeilen.map(({ r, l }) => (
        <section key={r}>
          <h3>
            {regionName(r)} <small className="zahl">{l.length}</small>
          </h3>
          <div
            className={s.zeile}
            onPointerMove={(e) => setUnter(nahe(e, l))}
            onPointerLeave={() => setUnter(null)}
            onClick={(e) => {
              const i = nahe(e as unknown as PointerEvent<HTMLDivElement>, l);
              if (i !== null) onWahl(i);
            }}
          >
            <Striche l={l} sicht={sicht} wahl={wahl} />
            {p && p.region === r && (
              <span className={cx(s.fahne, p.l > 0.7 && s.fahneLinks)} style={{ left: `${p.l * 100}%` }}>
                {p.name}
              </span>
            )}
          </div>
        </section>
      ))}
      <i className={s.lot} style={{ left: `${lage * 100}%` }} aria-hidden="true" />
    </div>
  );
}
const Striche = memo(function Striche({
  l,
  sicht,
  wahl,
}: {
  l: readonly Station[];
  sicht: ReadonlySet<number>;
  wahl: number | null;
}) {
  return l.map((p) => (
    <i
      key={p.i}
      data-wahl={p.i === wahl || undefined}
      data-aus={!sicht.has(p.i) || undefined}
      style={{ left: `${p.l * 100}%`, height: `${34 + p.gewicht * 22}%`, background: p.farbe }}
    />
  ));
});
