import { artName, epochen, kategorieName, regionName } from '../content/data.ts';
import { CATEGORIES, KINDS, REGIONS } from '../content/vocab.ts';
import { umschalten, type Filter } from '../core/filter.ts';
import { txt } from '../ansichten/archiv/texte.ts';
import { KategorieIcon } from './Icon.tsx';
import { cx, zeitStil } from './index.tsx';
import s from './filter.module.css';

interface Props {
  filter: Filter;
  onFilter: (f: Filter) => void;
  className?: string;
}

/** Epochen als Farbstreifen: Schmale Schichten, die sich beim Wählen heben */
export function Epochenwahl({ filter, onFilter, className }: Props) {
  const t = txt.use();
  return (
    <div className={cx(s.epochen, className)} role="group" aria-label={t.epoche}>
      {epochen().map((e) => (
        <button
          key={e.id}
          type="button"
          className="zeit"
          style={zeitStil(e.id)}
          aria-pressed={filter.epochen.includes(e.id)}
          aria-label={`${e.name}, ${e.zeitraum}`}
          title={`${e.name}, ${e.zeitraum}`}
          onClick={() => onFilter({ ...filter, epochen: umschalten(filter.epochen, e.id) })}
        >
          <i aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

export function Kategorienwahl({
  filter,
  onFilter,
  className,
  beschriftet,
}: Props & { beschriftet?: boolean }) {
  const t = txt.use();
  return (
    <div
      className={cx(s.kategorien, beschriftet && s.beschriftet, className)}
      role="group"
      aria-label={t.kategorie}
    >
      {CATEGORIES.map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={filter.kategorien.includes(k)}
          aria-label={beschriftet ? undefined : kategorieName(k)}
          title={kategorieName(k)}
          onClick={() => onFilter({ ...filter, kategorien: umschalten(filter.kategorien, k) })}
        >
          <KategorieIcon id={k} size={20} />
          {beschriftet && <span>{kategorieName(k)}</span>}
        </button>
      ))}
    </div>
  );
}

export function Regionenwahl({ filter, onFilter }: Props) {
  const t = txt.use();
  return (
    <label className={s.auswahl}>
      <span className="nur-vorlesen">{t.region}</span>
      <select
        value={filter.regionen[0] ?? ''}
        onChange={(e) =>
          onFilter({
            ...filter,
            regionen: e.target.value ? [e.target.value as (typeof REGIONS)[number]] : [],
          })
        }
      >
        <option value="">{t.alleRegionen}</option>
        {REGIONS.map((r) => (
          <option key={r} value={r}>
            {regionName(r)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Artenwahl({ filter, onFilter }: Props) {
  const t = txt.use();
  return (
    <label className={s.auswahl}>
      <span className="nur-vorlesen">{t.art}</span>
      <select
        value={filter.arten[0] ?? ''}
        onChange={(e) =>
          onFilter({ ...filter, arten: e.target.value ? [e.target.value as (typeof KINDS)[number]] : [] })
        }
      >
        <option value="">{t.alleArten}</option>
        {KINDS.map((r) => (
          <option key={r} value={r}>
            {artName(r)}
          </option>
        ))}
      </select>
    </label>
  );
}
