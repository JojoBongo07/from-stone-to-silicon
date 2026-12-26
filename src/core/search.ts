/**
 * Kleine, abhängigkeitsfreie Volltextsuche: Umlaut- und akzentunabhängig, Präfix- und
 * Teilworttreffer, Tippfehlertoleranz über Damerau-Levenshtein.
 */

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Zusätzlich ohne Umlaut-Umschrift („Fluegel“ und „Flugel“ finden „Flügel“). */
const loose = (s: string): string => s.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');

export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let pp: number[] = [];
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(p[j]! + 1, c[j - 1]! + 1, p[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2]! + 1);
      c.push(v);
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    pp = p;
    p = c;
  }
  return p[b.length]!;
}

export interface SearchDoc {
  id: string;
  /** Felder mit absteigendem Gewicht */
  fields: { text: string; weight: number }[];
  /** Grundgewicht, z. B. Bedeutung des Eintrags (0…1) */
  boost?: number;
}

interface IndexedDoc {
  id: string;
  boost: number;
  fields: { words: string[]; joined: string; weight: number }[];
}

export class SearchIndex {
  private readonly docs: IndexedDoc[];

  constructor(docs: SearchDoc[]) {
    this.docs = docs.map((d) => ({
      id: d.id,
      boost: d.boost ?? 0,
      fields: d.fields
        .filter((f) => f.text)
        .map((f) => {
          const joined = loose(normalize(f.text));
          return { joined, words: joined.split(' '), weight: f.weight };
        }),
    }));
  }

  search(query: string, limit = 30): { id: string; score: number }[] {
    const terms = loose(normalize(query)).split(' ').filter(Boolean);
    if (!terms.length) return [];
    const out: { id: string; score: number }[] = [];
    for (const d of this.docs) {
      let total = 0;
      let all = true;
      for (const t of terms) {
        let best = 0;
        for (const f of d.fields) best = Math.max(best, f.weight * matchField(t, f));
        if (best === 0) {
          all = false;
          break;
        }
        total += best;
      }
      if (!all) continue;
      const phrase = terms.join(' ');
      if (d.fields[0]?.joined === phrase) total += 6;
      else if (d.fields[0]?.joined.startsWith(phrase)) total += 2;
      out.push({ id: d.id, score: total / terms.length + d.boost * 0.5 });
    }
    return out.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, limit);
  }
}

function matchField(term: string, f: { words: string[]; joined: string }): number {
  let best = 0;
  const maxEdits = term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0;
  for (const w of f.words) {
    if (w === term) return 1;
    if (w.startsWith(term)) best = Math.max(best, 0.75 + 0.2 * (term.length / w.length));
    else if (term.length >= 3 && w.includes(term)) best = Math.max(best, 0.5);
    else if (best < 0.4 && maxEdits) {
      const d = editDistance(term, w, maxEdits);
      if (d <= maxEdits) best = Math.max(best, 0.4 - 0.1 * (d - 1));
      else if (w.length > term.length && editDistance(term, w.slice(0, term.length), 1) <= 1)
        best = Math.max(best, 0.25);
    }
  }
  return best;
}
