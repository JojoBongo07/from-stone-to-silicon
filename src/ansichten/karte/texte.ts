import { mehrsprachig } from '../../i18n/index.ts';
import { zahl } from '../../core/time.ts';

export const txt = mehrsprachig({
  de: {
    titel: 'Weltkarte',
    einleitung:
      'Zieh den Zeiger durch die Zeit. Ein Ort leuchtet auf, wenn dort etwas begann, ankam oder groß wurde.',
    ansicht: 'Darstellung',
    welt: 'Karte',
    regionen: 'Regionen im Vergleich',
    regionenText:
      'Jede Zeile ist eine Weltregion, jeder Strich ein Ort aus dieser Sammlung. So siehst du, was gleichzeitig geschah und was sich unabhängig voneinander wiederholte.',
    kartenname: 'Weltkarte der Technikgeschichte. Pfeiltasten verschieben, Plus und Minus zoomen.',
    regionenname: 'Zeitstreifen der Weltregionen',
    zeit: 'Zeit',
    abspielen: 'Zeit abspielen',
    anhalten: 'Anhalten',
    naeher: 'Näher heran',
    weiter: 'Weiter weg',
    einpassen: 'Ganze Welt',
    arten: 'Arten von Ereignissen',
    kategorie: 'Bereich',
    alleKategorien: 'Alle Bereiche',
    wegFeld: 'Weg einer Technik verfolgen',
    wegPlatz: 'Technik suchen, etwa Papier',
    weitGereist: 'Weit gereist',
    alleOrte: 'Zurück zu allen Orten',
    wegZeigen: 'Alle Orte dieser Technik',
    eintrag: 'Eintrag lesen',
    imBaum: 'Im Baum zeigen',
    hier: (n: number) => `${n} Funde an dieser Stelle`,
    inDieserZeit: (n: number) =>
      n === 0
        ? 'Aus dieser Zeit kein Ort in der Sammlung'
        : n === 1
          ? 'Ein Ort aus dieser Zeit'
          : `${zahl(n)} Orte aus dieser Zeit`,
    wegOrte: (n: number) => (n === 1 ? 'Ein Ort' : `${n} Orte`),
    ohneOrt: 'Zu diesem Eintrag ist noch kein Ort verzeichnet.',
    umstritten: 'Die Datierung oder Deutung ist umstritten.',
    legende: 'Farbe zeigt die Zeit, Form die Art des Ereignisses.',
    boegen:
      'Gestrichelte Bögen führen vom nächstgelegenen früheren Ort zu einem Ort der Verbreitung. Sie sind eine Vereinfachung, kein belegter Reiseweg.',
    ohneBoegen:
      'Orte ohne Bogen stehen für sich: Dort entstand etwas neu, oder ein Weg dorthin ist nicht belegt.',
    luecken:
      'Eine leere Fläche heißt nicht, dass dort nichts geschah. Sie zeigt auch, wo wenig gegraben und wenig aufgeschrieben wurde und was dieser Sammlung noch fehlt.',
    schliessen: 'Auswahl aufheben',
    laedt: 'Karte wird geladen',
    fehler: 'Die Orte konnten nicht geladen werden.',
    nochmal: 'Noch einmal versuchen',
  },
});
