import { useMemo, useState, type CSSProperties } from 'react';
import { tech } from '../../content/data.ts';
import { datierung } from '../../core/time.ts';
import { archivId } from '../../tal/auskunft.ts';
import { REIHENFOLGE } from '../../tal/koennen.ts';
import { talTexte } from '../../tal/texte/index.ts';
import type { Zustand } from '../../tal/typen.ts';
import { Dialog, Knopf, KnopfVerweis, cx, zeitStil } from '../../ui/index.tsx';
import { href } from '../../core/router.ts';
import { Kern } from './Kern.tsx';
import { Vermaechtnisse } from './Land.tsx';
import s from './tal.module.css';

interface Zeile {
  id: string;
  name: string;
  g: number;
  jahr: number;
  wann: string;
  epoche: Parameters<typeof zeitStil>[0];
}
/** Paare, die im Tal andersherum kamen als in der Geschichte, die auffälligsten zuerst */
export function umkehrungen(eigen: string[], echt: string[]): [string, string][] {
  const E = new Map(echt.map((id, i) => [id, i])),
    l: { a: string; b: string; w: number }[] = [];
  eigen.forEach((a, i) => {
    for (let j = i + 1; j < eigen.length; j++) {
      const b = eigen[j]!,
        d = E.get(a)! - E.get(b)!;
      if (d > 2) l.push({ a, b, w: d + (j - i) });
    }
  });
  const aus: [string, string][] = [],
    weg = new Set<string>();
  for (const x of l.sort((p, q) => q.w - p.w)) {
    if (weg.has(x.a) || weg.has(x.b)) continue;
    aus.push([x.a, x.b]);
    weg.add(x.a).add(x.b);
    if (aus.length === 3) break;
  }
  return aus;
}

export function Rueckblick({
  z,
  offen,
  fertig,
  onZu,
}: {
  z: Zustand;
  offen: boolean;
  fertig: boolean;
  onZu: () => void;
}) {
  const t = talTexte.use(),
    { ui } = t;
  const [aktiv, setAktiv] = useState<string | null>(null);
  const { eigen, echt } = useMemo(() => {
    const l: Zeile[] = Object.entries(z.wissen)
      .filter(([, w]) => w.seit > 0)
      .map(([id, w]) => {
        const e = tech(archivId(z.welt, id))!;
        return {
          id,
          name: t.koennen(z.welt, id).n,
          g: w.seit,
          jahr: e.jahr,
          wann: datierung(e),
          epoche: e.epoche,
        };
      });
    return {
      eigen: [...l].sort((a, b) => a.g - b.g || REIHENFOLGE.get(a.id)! - REIHENFOLGE.get(b.id)!),
      echt: [...l].sort((a, b) => a.jahr - b.jahr || REIHENFOLGE.get(a.id)! - REIHENFOLGE.get(b.id)!),
    };
  }, [z, t]);
  if (!offen) return null;
  const verloren = z.chronik.filter((e) => e.art === 'verloren').length;
  const fremd = Object.values(z.wissen).filter((w) => w.von && w.von !== 'schrift').length;
  const paare = umkehrungen(
      eigen.map((x) => x.id),
      echt.map((x) => x.id),
    ),
    platz = new Map(echt.map((x, i) => [x.id, i]));
  const n = eigen.length,
    name = (id: string): string => t.koennen(z.welt, id).n;
  const seite = (l: Zeile[], rechts: boolean) => (
    <ol className={cx(s.steig, rechts && s.steigRechts)} aria-label={rechts ? ui.geschichte : ui.euer}>
      {l.map((x) => (
        <li
          key={x.id}
          data-aktiv={aktiv === x.id || undefined}
          onPointerEnter={() => setAktiv(x.id)}
          onClick={() => setAktiv(x.id)}
        >
          <span>{x.name}</span> <small className="zahl">{rechts ? x.wann : x.g}</small>
        </li>
      ))}
    </ol>
  );
  return (
    <Dialog
      offen={offen}
      onZu={onZu}
      titel={
        z.zuEnde === 'erloschen'
          ? ui.erloschenTitel
          : fertig
            ? t.vermaechtnis.silizium!.n
            : ui.rueckTitel(z.runde - 1)
      }
      className={s.rueckblick}
    >
      <p className="lese">
        {z.zuEnde === 'erloschen'
          ? ui.erloschenText
          : fertig
            ? ui.fertigText
            : ui.rueckZahlen(n - fremd, fremd, verloren)}
      </p>
      {fertig && <p>{ui.rueckZahlen(n - fremd, fremd, verloren)}</p>}
      <Kern z={z} onWahl={() => undefined} />
      {n > 3 && (
        <section>
          <h3>{ui.rueckKette}</h3>
          <p>{ui.rueckKetteText}</p>
          {paare.length > 0 && (
            <ul className={s.saetze}>
              {paare.map(([a, b]) => (
                <li key={a}>{ui.umgekehrt(name(a), name(b))}</li>
              ))}
            </ul>
          )}
          <div
            className={s.steigbild}
            style={{ '--n': n } as CSSProperties}
            onPointerLeave={() => setAktiv(null)}
          >
            {seite(eigen, false)}
            <svg viewBox={`0 0 100 ${n}`} preserveAspectRatio="none" aria-hidden="true">
              {eigen.map((x, i) => (
                <line
                  key={x.id}
                  className="zeit"
                  style={{ ...zeitStil(x.epoche), stroke: 'var(--zeit)' }}
                  x1="0"
                  x2="100"
                  y1={i + 0.5}
                  y2={platz.get(x.id)! + 0.5}
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={aktiv === x.id ? 4 : 1.6}
                  opacity={aktiv && aktiv !== x.id ? 0.25 : 1}
                />
              ))}
            </svg>
            {seite(echt, true)}
          </div>
        </section>
      )}
      <Vermaechtnisse z={z} />
      <p className="lese">{ui.rueckZiel}</p>
      <div className={s.dialogfuss}>
        {!z.zuEnde && (
          <Knopf art="haupt" onClick={onZu}>
            {ui.weiterImTal}
          </Knopf>
        )}
        <KnopfVerweis href={href('tal')} art={z.zuEnde ? 'haupt' : 'neben'}>
          {ui.neuesTal}
        </KnopfVerweis>
      </div>
    </Dialog>
  );
}
