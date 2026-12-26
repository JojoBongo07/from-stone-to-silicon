/**
 * Gleicht jede Quelle mit einem öffentlichen Verzeichnis ab:
 *   DOI  → Crossref, sonst DataCite     ISBN → Open Library     URL → Seite abrufen
 * Verglichen werden Titel, Jahr und erster Nachname. Das Ergebnis steht in docs/quellenpruefung.json;
 * geprüfte Quellen werden beim nächsten Lauf übersprungen (`--neu` prüft alle, `--nur=id,id` einzelne).
 */
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { loadContent } from './lib-content.ts';
import type { Source } from '../src/content/schema.ts';

interface Befund {
  am: string;
  weg: 'crossref' | 'datacite' | 'openlibrary' | 'url' | 'keiner';
  ok: boolean;
  /** Was nicht passt; bei ok leer */
  hinweis?: string;
  gefunden?: string;
}
const DATEI = 'docs/quellenpruefung.json';
const heute = new Date().toISOString().slice(0, 10);
const neu = process.argv.includes('--neu'),
  nur = process.argv
    .find((a) => a.startsWith('--nur='))
    ?.slice(6)
    .split(',');
const alt: Record<string, Befund> =
  !neu && existsSync(DATEI) ? (JSON.parse(readFileSync(DATEI, 'utf8')) as Record<string, Befund>) : {};

const norm = (s: string): string[] =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .split(/[^a-z0-9\u0400-\u04ff]+/)
    .filter((w) => w.length > 2);
/** Anteil der kürzeren Wortliste, der in der längeren vorkommt */
const aehnlich = (a: string, b: string): number => {
  const x = new Set(norm(a)),
    y = new Set(norm(b)),
    [k, l] = x.size < y.size ? [x, y] : [y, x];
  return k.size ? [...k].filter((w) => l.has(w)).length / k.size : 0;
};
const warte = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function hole(url: string, kopf: Record<string, string> = {}): Promise<Response | null> {
  for (let v = 0; v < 4; v++) {
    try {
      const r = await fetch(url, {
        headers: { 'user-agent': 'quellenpruefung/1.0', ...kopf },
        signal: AbortSignal.timeout(20_000),
        redirect: 'follow',
      });
      if (r.status !== 429 && r.status < 500) return r;
      await r.body?.cancel();
    } catch {
      /* noch einmal */
    }
    await warte(800 * 2 ** v);
  }
  return null;
}
const nachname = (s: string): string => norm(s.split(/[;,&]/)[0] ?? '').at(-1) ?? '';

/** `auflage`: Das Verzeichnis nennt das Jahr einer Auflage; ein späterer Nachdruck ist keine Abweichung */
function vergleiche(
  q: Source,
  weg: Befund['weg'],
  titel: string[],
  jahre: number[],
  namen: string,
  auflage = false,
): Befund {
  const h: string[] = [],
    best = Math.max(0, ...titel.map((t) => aehnlich(q.titel, t)));
  if (titel.length && best < 0.6) h.push(`Titel weicht ab (${best.toFixed(2)})`);
  if (!titel.length) h.push('kein Titel im Verzeichnis');
  const jahr = typeof q.jahr === 'number' ? q.jahr : parseInt(String(q.jahr), 10),
    nachdruck = auflage && jahre.some((j) => j > jahr + 1);
  // Heutige Ausgaben alter Schriften nennen Verfasser und Erscheinungsjahr des Originals im Titel
  if (q.typ === 'primaer') {
    const imTitel = titel.flatMap(norm);
    if (imTitel.includes(String(jahr))) jahre = [...jahre, jahr];
    namen += ` ${imTitel.join(' ')}`;
  }
  if (jahre.length && Number.isFinite(jahr) && !nachdruck && !jahre.some((j) => Math.abs(j - jahr) <= 1))
    h.push(`Jahr ${q.jahr} statt ${[...new Set(jahre)].join('/')}`);
  const n = q.autoren ? nachname(q.autoren) : '';
  if (n && namen && !norm(namen).includes(n)) h.push(`Name „${n}“ nicht gefunden`);
  return {
    am: heute,
    weg,
    ok: !h.length,
    ...(h.length
      ? { hinweis: h.join('; '), gefunden: `${titel[0] ?? ''} | ${jahre.join('/')} | ${namen.slice(0, 80)}` }
      : nachdruck
        ? { hinweis: `Auflage ${jahre.join('/')}` }
        : {}),
  };
}

interface Crossref {
  message: {
    title?: string[];
    subtitle?: string[];
    'original-title'?: string[];
    author?: { family?: string; given?: string; name?: string }[];
    editor?: { family?: string; given?: string }[];
    issued?: { 'date-parts': number[][] };
    published?: { 'date-parts': number[][] };
    'published-print'?: { 'date-parts': number[][] };
    'published-online'?: { 'date-parts': number[][] };
  };
}
async function doi(q: Source): Promise<Befund> {
  const id = encodeURIComponent(q.doi!),
    r = await hole(`https://api.crossref.org/works/${id}`);
  if (r?.ok) {
    const m = ((await r.json()) as Crossref).message;
    const jahre = (['issued', 'published', 'published-print', 'published-online'] as const).flatMap(
      (k) => m[k]?.['date-parts']?.[0]?.[0] ?? [],
    );
    const voll = (m.title ?? []).map((t) => [t, ...(m.subtitle ?? [])].join(' '));
    return vergleiche(
      q,
      'crossref',
      [...(m.title ?? []), ...voll, ...(m['original-title'] ?? [])],
      jahre,
      // Mit Vornamen: Bei „Lam Lay Yong“ hält Crossref den letzten Teil für den Familiennamen
      [...(m.author ?? []), ...(m.editor ?? [])]
        .map((a) => ('name' in a && a.name) || [a.given, a.family].filter(Boolean).join(' '))
        .join('; '),
      q.typ === 'buch',
    );
  }
  const d = await hole(`https://api.datacite.org/dois/${id}`);
  if (d?.ok) {
    const a = (
      (await d.json()) as {
        data: {
          attributes: { titles: { title: string }[]; publicationYear: number; creators: { name: string }[] };
        };
      }
    ).data.attributes;
    return vergleiche(
      q,
      'datacite',
      a.titles.map((t) => t.title),
      [a.publicationYear],
      a.creators.map((c) => c.name).join('; '),
    );
  }
  return {
    am: heute,
    weg: 'crossref',
    ok: false,
    hinweis: `DOI nicht gefunden (${r?.status ?? 'keine Antwort'})`,
  };
}
async function isbn(q: Source): Promise<Befund> {
  const nr = q.isbn!.replace(/-/g, ''),
    r = await hole(`https://openlibrary.org/isbn/${nr}.json`);
  if (!r?.ok)
    return {
      am: heute,
      weg: 'openlibrary',
      ok: false,
      hinweis: `ISBN nicht gefunden (${r?.status ?? 'keine Antwort'})`,
    };
  const b = (await r.json()) as {
    title: string;
    subtitle?: string;
    full_title?: string;
    publish_date?: string;
  };
  const jahr = b.publish_date?.match(/\d{4}/)?.[0];
  return vergleiche(
    q,
    'openlibrary',
    [b.title, `${b.title} ${b.subtitle ?? ''}`, b.full_title ?? b.title],
    jahr ? [+jahr] : [],
    '',
    true,
  );
}
const BROWSER =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const lauf = promisify(execFile);
/** Manche Server (etwa whc.unesco.org) weisen Nodes TLS-Handschlag ab, curl aber nicht */
async function mitCurl(u: string): Promise<{ status: number; text: string }> {
  try {
    const { stdout } = await lauf(
      'curl',
      ['-sL', '-m', '25', '-A', BROWSER, '-H', 'accept-language: de,en;q=0.8', '-w', '\n%{http_code}', u],
      { maxBuffer: 4e7 },
    );
    const i = stdout.lastIndexOf('\n');
    return { status: +stdout.slice(i + 1), text: stdout.slice(0, i) };
  } catch {
    return { status: 0, text: '' };
  }
}
async function url(q: Source): Promise<Befund> {
  const r = await hole(q.url!, { 'user-agent': BROWSER, accept: 'text/html,application/pdf,*/*' });
  let status = r?.status ?? 0,
    text = '';
  if (r?.ok && (r.headers.get('content-type') ?? '').includes('html')) text = await r.text();
  else await r?.body?.cancel();
  if (!r?.ok) ({ status, text } = await mitCurl(q.url!));
  if (status < 200 || status >= 400)
    return { am: heute, weg: 'url', ok: false, hinweis: status ? `Status ${status}` : 'keine Antwort' };
  const titel =
    text
      .match(/<title[^>]*>([^<]*)/i)?.[1]
      ?.replace(/\s+/g, ' ')
      .trim() ?? '';
  return {
    am: heute,
    weg: 'url',
    ok: true,
    ...(titel && aehnlich(titel, q.titel) < 0.34 ? { hinweis: `Seitentitel: ${titel.slice(0, 120)}` } : {}),
  };
}

const quellen = loadContent(true).quellen.filter((q) => (nur ? nur.includes(q.id) : !alt[q.id]?.ok));
const bekannt = new Set(loadContent(true).quellen.map((q) => q.id));
for (const id of Object.keys(alt)) if (!bekannt.has(id)) delete alt[id];
let fertig = 0;
const reihe = [...quellen];
const schreibe = (): void =>
  writeFileSync(
    DATEI,
    JSON.stringify(Object.fromEntries(Object.entries(alt).sort(([a], [b]) => a.localeCompare(b))), null, 1) +
      '\n',
  );
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let q = reihe.shift(); q; q = reihe.shift()) {
      alt[q.id] = q.doi
        ? await doi(q)
        : q.isbn
          ? await isbn(q)
          : q.url
            ? await url(q)
            : { am: heute, weg: 'keiner', ok: false, hinweis: 'weder DOI noch ISBN noch Adresse' };
      const b = alt[q.id]!;
      if (!b.ok) console.log(`${q.id}: ${b.hinweis}${b.gefunden ? `  [${b.gefunden}]` : ''}`);
      if (++fertig % 40 === 0) {
        schreibe();
        console.log(`… ${fertig}/${quellen.length}`);
      }
      await warte(120);
    }
  }),
);
schreibe();
const l = Object.values(alt),
  z = (w: Befund['weg']): string =>
    `${w} ${l.filter((b) => b.weg === w && b.ok).length}/${l.filter((b) => b.weg === w).length}`;
console.log(
  `Geprüft: ${l.length} Quellen, ${l.filter((b) => b.ok).length} ohne Beanstandung (${(['crossref', 'datacite', 'openlibrary', 'url', 'keiner'] as const).map(z).join(', ')})`,
);
