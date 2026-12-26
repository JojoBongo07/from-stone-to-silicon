import { useMemo } from 'react';
import { epochen } from '../../content/data.ts';
import { jahrText } from '../../core/time.ts';
import { rundeJahr, type Zeitskala } from '../../core/zeitskala.ts';
import { Duennschliff } from '../../duennschliff/Duennschliff.tsx';
import { SymbolKnopf } from '../../ui/index.tsx';
import type { Station } from './kartenbild.ts';
import { txt } from './texte.ts';
import s from './karte.module.css';

interface Props {
  skala: Zeitskala;
  lage: number;
  onLage: (l: number) => void;
  onFertig: () => void;
  laeuft: boolean;
  onLauf: () => void;
  stationen: readonly Station[];
}

/** Der Bohrkern als Schieberegler: jede Epoche gleich breit, darüber ein Strich je Ort */
export function Zeitstreifen({ skala, lage, onLage, onFertig, laeuft, onLauf, stationen }: Props) {
  const t = txt.use(),
    l = epochen(),
    i = skala.epoche(lage);
  const kanten = useMemo(() => Float32Array.from({ length: 18 }, (_, n) => n / 17), []);
  const striche = useMemo(
    () => stationen.map((p) => `M${(p.l * 1000).toFixed(1)} 10v-${2 + p.gewicht * 2.4}`).join(''),
    [stationen],
  );
  return (
    <div className={s.streifen}>
      <SymbolKnopf
        name={laeuft ? 'pause' : 'abspielen'}
        label={laeuft ? t.anhalten : t.abspielen}
        onClick={onLauf}
      />
      <div className={s.kern}>
        <svg viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">
          <path d={striche} vectorEffect="non-scaling-stroke" />
        </svg>
        <Duennschliff kanten={kanten} aktiv={i} skala={0.42} wellen={0.35} className={s.schliff} />
        <input
          type="range"
          min={0}
          max={1}
          step={0.001}
          value={lage}
          aria-label={t.zeit}
          aria-valuetext={`${jahrText(rundeJahr(skala.jahr(lage)))}, ${l[i]!.name}`}
          onChange={(e) => onLage(+e.target.value)}
          onPointerUp={onFertig}
          onKeyUp={onFertig}
        />
        <i style={{ left: `${lage * 100}%` }} aria-hidden="true" />
      </div>
    </div>
  );
}
