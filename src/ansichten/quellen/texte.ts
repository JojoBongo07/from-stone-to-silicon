import { mehrsprachig } from '../../i18n/index.ts';
import { zahl } from '../../core/time.ts';
import type { Beleg } from '../../content/types.ts';

export const txt = mehrsprachig({
  de: {
    titel: 'Quellen',
    einleitung: (n: number, g: number) =>
      `${zahl(n)} Arbeiten, Bücher und Sammlungen stehen hinter den Einträgen, Experimenten und Ereignissen. ${g === n ? 'Alle' : zahl(g)} sind mit öffentlichen Verzeichnissen wie Crossref und Open Library oder der Webseite selbst abgeglichen.`,
    suche: 'Autor, Titel, Eintrag suchen',
    art: 'Art der Quelle',
    alle: 'Alle',
    arten: {
      artikel: 'Fachartikel',
      buch: 'Bücher',
      museum: 'Museen',
      institution: 'Institutionen',
      nachschlagewerk: 'Nachschlagewerke',
      patent: 'Patente',
      primaer: 'Zeitgenössisch',
    } satisfies Record<Beleg['typ'], string>,
    ordnung: 'Reihenfolge',
    nachName: 'Nach Name',
    nachJahr: 'Neueste zuerst',
    treffer: (n: number) => (n === 1 ? 'Eine Quelle' : `${zahl(n)} Quellen`),
    keine: 'Keine Quelle passt zu dieser Suche.',
    zuruecksetzen: 'Suche zurücksetzen',
    belegt: 'Belegt',
    versuch: (n: string) => `Experiment „${n}“`,
    vergleich: (n: string) => `Vergleich „${n}“`,
    tal: 'Ereignisse in „Das Tal“',
    ohne: 'Weiterführend',
    ohneJahr: 'Ohne Jahr',
    buchstaben: 'Zum Buchstaben springen',
    isbn: 'ISBN',
    fehler: 'Das Verzeichnis konnte nicht geladen werden.',
    nochmal: 'Noch einmal versuchen',
  },
});
