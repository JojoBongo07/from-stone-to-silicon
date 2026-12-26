/**
 * Schreibt docs/QUELLEN.md aus den gebauten Inhalten: jede Quelle mit Verweis und dem, was sie belegt.
 * Braucht `npm run content`; `npm run sources:list` erledigt beides.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { Beleg, CoreData, ExtraData } from '../src/content/types.ts';
import { LABORE } from '../src/labor/verzeichnis.ts';

const lies = <T>(name: string): T =>
  JSON.parse(readFileSync(new URL(`../src/generated/de/${name}`, import.meta.url), 'utf8')) as T;
const quellen = lies<Beleg[]>('quellen.json'),
  kern = lies<CoreData>('core.json'),
  extra = lies<ExtraData>('extra.json');

const GRUPPEN: [string, string[]][] = [
  ['Fachaufsätze', ['artikel']],
  ['Bücher', ['buch']],
  ['Museen', ['museum']],
  ['Institutionen und Forschungseinrichtungen', ['institution']],
  ['Nachschlagewerke', ['nachschlagewerk']],
  ['Primärquellen und Patente', ['primaer', 'patent']],
];
const eintrag = new Map(kern.tech.map((t) => [t.id, t.name])),
  vergleich = new Map(extra.vergleiche.map((v) => [v.id, v.titel])),
  versuch = new Map(LABORE.map((l) => [l.id, l.titel]));
const zweck = (f: string): string => {
  const [art, id = ''] = f.split(':');
  if (art === 'labor') return `Experiment „${versuch.get(id) ?? id}“`;
  if (art === 'vergleich') return `Vergleich „${vergleich.get(id) ?? id}“`;
  if (art === 'tal') return 'Das Tal';
  return eintrag.get(f) ?? f;
};
const verweis = (q: Beleg): string => {
  if (q.doi)
    return `[doi:${q.doi}](https://doi.org/${encodeURI(q.doi).replace(/[()]/g, encodeURIComponent)})`;
  if (q.url) return `<${q.url}>`;
  return q.isbn ? `ISBN ${q.isbn}` : '';
};
const punkt = (s: string): string => (/[.?!]$/.test(s) ? s : `${s}.`);
const zeile = (q: Beleg): string => {
  const kopf = `${q.autoren}${q.jahr ? ` (${q.jahr})` : ''}: *${q.titel.replace(/\*/g, '\\*')}*`;
  return `- ${[punkt(kopf), q.in ? punkt(q.in) : '', verweis(q)].filter(Boolean).join(' ')} Belegt: ${q.fuer.map(zweck).join(', ')}`;
};

const geprueft = quellen.filter((q) => q.geprueft).length;
const text = [
  '# Quellenverzeichnis',
  '',
  '<!-- Erzeugt mit `npm run sources:list`. Änderungen gehören nach content/quellen/. -->',
  '',
  `${quellen.length} Quellen belegen ${kern.tech.length} Einträge, die Experimente, die Vergleiche und das Spiel. ` +
    `${geprueft} davon hat \`npm run sources:verify\` mit Crossref, DataCite, Open Library oder der angegebenen Seite abgeglichen; ` +
    'das Protokoll steht in `quellenpruefung.json`.',
  '',
  ...GRUPPEN.flatMap(([name, typen]) => {
    const l = quellen
      .filter((q) => typen.includes(q.typ))
      .sort(
        (a, b) =>
          a.autoren.localeCompare(b.autoren, 'de') ||
          String(a.jahr ?? '').localeCompare(String(b.jahr ?? '')),
      );
    return [`## ${name} (${l.length})`, '', ...l.map(zeile), ''];
  }),
].join('\n');
writeFileSync(new URL('../docs/QUELLEN.md', import.meta.url), text);
console.log(`docs/QUELLEN.md: ${quellen.length} Quellen, ${geprueft} abgeglichen`);
