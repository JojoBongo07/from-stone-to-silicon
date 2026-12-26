import { mehrsprachig } from '../../i18n/index.ts';
import { viele, zahl } from '../../core/time.ts';

export const txt = mehrsprachig({
  de: {
    titel: 'Feldbuch',
    leer: 'Noch ist alles dunkel. Jeder Eintrag, den du liest, bringt ein Korn zum Leuchten.',
    stand: (g: number, n: number, st: number, m: number, a: number) =>
      `${g === n ? `Alle ${n}` : `${zahl(g)} von ${n}`} Einträgen gelesen, ${st} von ${m} Stationen besucht, ${viele(a, 'eine Aufgabe', 'Aufgaben')} in der Werkstatt gelöst.`,
    mosaik: (g: number, n: number) => `Mosaik des Fortschritts: ${g} von ${n} Einträgen gelesen`,
    mosaikHinweis:
      'Jedes Korn ist ein Eintrag. Was du gelesen hast, leuchtet; ein heller Rand heißt gemerkt.',
    gelesen: 'gelesen',
    ungelesen: 'noch nicht gelesen',
    weiter: 'Hier geht es weiter',
    anschluss: (l: string[]) =>
      `Schließt an ${l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : l[0]} an.`,
    anfang: 'Ein guter Anfang.',
    fertig: 'Du hast jeden Eintrag gelesen.',
    gemerkt: 'Gemerkt',
    entfernen: (n: string) => `${n} nicht mehr merken`,
    notizen: 'Notizen',
    notizZu: (n: string) => `Notiz zu ${n}`,
    werkstatt: 'Werkstatt',
    aufgaben: (a: number, b: number) => `${a} von ${b} Aufgaben gelöst`,
    pfade: 'Pfade durch den Baum',
    pfadFertig: 'zu Ende gegangen',
    reise: 'Reise',
    besucht: 'besucht',
    offen: 'noch nicht besucht',
    tal: 'Das Tal',
    talZeile: (g: number, m: number) => `Generation ${zahl(g)}, ${viele(m, 'ein Mensch', 'Menschen')}`,
    talLeer: 'Noch kein Tal begonnen.',
    talNeu: 'Ein Tal beginnen',
    talAlle: 'Alle Täler',
    sicherung: 'Sichern und mitnehmen',
    sicherungText:
      'Dein Feldbuch und deine Täler liegen nur in diesem Browser. Als Datei kannst du sie aufheben oder auf ein anderes Gerät mitnehmen.',
    imKonto:
      'Dein Feldbuch und deine Täler liegen in deinem Claude-Konto. Du findest sie auf jedem Gerät wieder, auf dem du diese Seite öffnest.',
    fluechtig:
      'Dieser Browser speichert gerade nichts dauerhaft. Sichere dein Feldbuch als Datei, bevor du das Fenster schließt.',
    sichern: 'Als Datei sichern',
    gesichert: 'Feldbuch gesichert',
    nichtGesichert: 'Es wurde keine Datei gesichert',
    einlesen: 'Datei einlesen',
    leeren: 'Feldbuch leeren',
    leerenFrage:
      'Gelesenes, Gemerktes, Notizen und gelöste Aufgaben werden gelöscht. Deine Täler und Einstellungen bleiben.',
    leerenJa: 'Alles löschen',
    behalten: 'Behalten',
    geleert: 'Das Feldbuch ist leer',
    falsch: 'Diese Datei enthält kein Feldbuch.',
    talGelesen: 'Diese Datei enthält ein Tal. Du findest es jetzt unter „Das Tal“.',
    einspielen: 'Sicherung einlesen',
    inhalt: (g: number, n: number, t: number, wann: string) =>
      `${wann ? `Gesichert am ${wann}. ` : ''}Darin: ${viele(g, 'ein gelesener Eintrag', 'gelesene Einträge')}, ${viele(n, 'eine Notiz', 'Notizen')} und ${viele(t, 'ein Tal', 'Täler')}.`,
    vereinen: 'Mit meinem Feldbuch vereinen',
    vereinenText: 'Beim Vereinen geht nichts verloren. Ersetzen überschreibt dein jetziges Feldbuch.',
    ersetzen: 'Mein Feldbuch ersetzen',
    eingelesen: 'Die Sicherung ist eingelesen',
    ohnePlatz: (n: number) =>
      `${viele(n, 'Ein Tal hatte', 'Täler hatten')} keinen Platz mehr. Lösche ein altes Tal und lies die Datei noch einmal ein.`,
    einstellungen: 'Einstellungen',
  },
});
