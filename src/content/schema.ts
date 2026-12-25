import { z } from 'zod';
import { CATEGORIES, EPOCHS, KINDS, LINK_TYPES, REGIONS } from './vocab.ts';

/**
 * Schema der redaktionellen Inhalte (YAML). Wird nur beim Bauen und Testen ausgeführt,
 * die Anwendung selbst importiert ausschließlich Typen und bleibt frei von zod.
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'nur Kleinbuchstaben, Ziffern, Bindestriche');
const year = z.number().int().min(-4_000_000).max(2027);
const text = z.string().trim().min(1);

export const stationSchema = z.strictObject({
  /** Jahr, negativ = v. Chr. */
  jahr: year,
  bis: year.optional(),
  art: z.enum(KINDS),
  ort: text,
  region: z.enum(REGIONS),
  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),
  text: text,
  /** Datierung oder Deutung ist in der Fachwelt umstritten. */
  umstritten: z.boolean().optional(),
});

export const linkSchema = z.strictObject({
  von: id,
  typ: z.enum(LINK_TYPES),
  text: text,
});

export const personSchema = z.strictObject({
  name: text,
  leben: text.optional(),
  rolle: text,
});

export const techSchema = z.strictObject({
  id,
  epoche: z.enum(EPOCHS),
  kategorie: z.enum(CATEGORIES),
  art: z.enum(KINDS),
  /** 3 = Schlüsseltechnologie, 2 = wichtig, 1 = ergänzend */
  gewicht: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  jahr: year,
  bis: year.optional(),
  genauigkeit: z.enum(['genau', 'circa', 'spanne']),
  umstritten: z.boolean().optional(),
  name: text,
  auch: z.array(text).default([]),
  kurz: text.max(210),
  personen: z.array(personSchema).default([]),
  materialien: z.array(text).min(1),
  problem: text,
  funktion: text,
  herstellung: text,
  wirkung: text,
  besonders: text,
  debatte: text.optional(),
  stationen: z.array(stationSchema).min(1),
  links: z.array(linkSchema).default([]),
  quellen: z.array(id).min(2),
  labor: id.optional(),
});

export const sourceSchema = z.strictObject({
  id,
  typ: z.enum(['artikel', 'buch', 'museum', 'institution', 'nachschlagewerk', 'patent', 'primaer']),
  autoren: text,
  jahr: z.union([z.number().int(), text]).optional(),
  titel: text,
  in: text.optional(),
  doi: z.string().regex(/^10\.\d{4,9}\/\S+$/).optional(),
  isbn: text.optional(),
  url: z.url().optional(),
});

export const epochSchema = z.strictObject({
  id: z.enum(EPOCHS),
  von: year,
  bis: year,
  /** Gangunterschied in nm: bestimmt die Interferenzfarbe der Epoche. */
  gamma: z.number(),
  titel: text,
  /** Ein Wort für enge Stellen */
  kuerzel: text,
  name: text,
  zeitraum: text,
  ort: text,
  lat: z.number(),
  lon: z.number(),
  kurz: text,
  erzaehlung: z.array(text).min(2),
  fundstuecke: z.array(z.strictObject({ tech: id, text })).min(3),
  zeitgleich: text,
  labor: id.optional(),
  vergleich: id.optional(),
  einwand: text,
});

export const comparisonSchema = z.strictObject({
  id,
  titel: text,
  frage: text,
  a: z.strictObject({ name: text, tech: id }),
  b: z.strictObject({ name: text, tech: id }),
  zeilen: z
    .array(
      z.strictObject({
        merkmal: text,
        a: text,
        b: text,
        /** Optionaler Zahlenvergleich für die Balkendarstellung (gleiche Einheit). */
        wertA: z.number().optional(),
        wertB: z.number().optional(),
        skala: z.enum(['linear', 'log']).optional(),
      }),
    )
    .min(3),
  fazit: text,
  quellen: z.array(id).min(1),
});

export const pathSchema = z.strictObject({
  id,
  titel: text,
  frage: text,
  einleitung: text,
  schritte: z.array(z.strictObject({ tech: id, text })).min(4),
  schluss: text,
});

export const vocabSchema = z.strictObject({
  kategorien: z.record(z.enum(CATEGORIES), z.strictObject({ name: text, kurz: text, text })),
  regionen: z.record(z.enum(REGIONS), z.strictObject({ name: text })),
  arten: z.record(z.enum(KINDS), z.strictObject({ name: text, text })),
  beziehungen: z.record(z.enum(LINK_TYPES), z.strictObject({ name: text, text, hin: text, her: text })),
});

export type Tech = z.infer<typeof techSchema>;
export type Station = z.infer<typeof stationSchema>;
export type Link = z.infer<typeof linkSchema>;
export type Person = z.infer<typeof personSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type Epoch = z.infer<typeof epochSchema>;
export type Comparison = z.infer<typeof comparisonSchema>;
export type Path = z.infer<typeof pathSchema>;
export type Vocab = z.infer<typeof vocabSchema>;
