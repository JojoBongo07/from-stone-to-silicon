/** Bauteile eines Smartphones, ihr Werkzeug und was vorher geschehen sein muss */
export type Werkzeug = 'finger' | 'dreher' | 'waerme' | 'spatel' | 'pinzette';
export type TeilId =
  | 'strom'
  | 'schrauben'
  | 'display'
  | 'akkustecker'
  | 'displaykabel'
  | 'akku'
  | 'kamera'
  | 'lautsprecher'
  | 'motor'
  | 'buchse'
  | 'platine'
  | 'haube'
  | 'prozessor'
  | 'speicher'
  | 'funk'
  | 'sensor'
  | 'gehaeuse';
export interface Bauteil {
  id: TeilId;
  name: string;
  werkzeug: Werkzeug;
  /** muss vorher erledigt sein */
  nach: TeilId[];
  /** kein eigenes Teil auf dem Tisch, nur ein Handgriff */
  griff?: boolean;
  tut: string;
  /** Einträge des Archivs, auf denen das Teil beruht */
  tech: string[];
}
export const WERKZEUGNAMEN: Record<Werkzeug, string> = {
  finger: 'Finger',
  dreher: 'Schraubendreher',
  waerme: 'Wärme und Saugnapf',
  spatel: 'Kunststoffspatel',
  pinzette: 'Pinzette',
};
export const TEILE: Bauteil[] = [
  {
    id: 'strom',
    name: 'Ausschalten',
    werkzeug: 'finger',
    nach: [],
    griff: true,
    tut: 'Ohne Strom kann beim Öffnen weniger passieren.',
    tech: [],
  },
  {
    id: 'schrauben',
    name: 'Schrauben',
    werkzeug: 'dreher',
    nach: ['strom'],
    tut: 'Zwei winzige Schrauben halten den Rahmen am unteren Rand. Schraubgewinde kannte schon die Antike, passende aus der Fabrik gibt es seit der Drehbank.',
    tech: ['archimedische-schraube', 'drehbank'],
  },
  {
    id: 'display',
    name: 'Display',
    werkzeug: 'waerme',
    nach: ['schrauben'],
    tut: 'Gehärtetes Glas, darunter ein unsichtbares Gitter, das Finger spürt, und Millionen einzeln gesteuerter Leuchtpunkte.',
    tech: ['glas', 'touchscreen', 'lcd'],
  },
  {
    id: 'akkustecker',
    name: 'Akku abstecken',
    werkzeug: 'spatel',
    nach: ['display'],
    griff: true,
    tut: 'Jetzt führt nichts mehr Strom.',
    tech: [],
  },
  {
    id: 'displaykabel',
    name: 'Displaykabel lösen',
    werkzeug: 'spatel',
    nach: ['akkustecker'],
    griff: true,
    tut: 'Ein flaches Folienkabel mit Dutzenden Leitungen.',
    tech: [],
  },
  {
    id: 'akku',
    name: 'Akku',
    werkzeug: 'spatel',
    nach: ['akkustecker'],
    tut: 'Lithium-Ionen wandern beim Laden ins Graphit und beim Entladen zurück. Er nimmt den größten Teil des Gehäuses ein.',
    tech: ['batterie', 'lithium-ionen'],
  },
  {
    id: 'kamera',
    name: 'Kamera',
    werkzeug: 'pinzette',
    nach: ['displaykabel'],
    tut: 'Mehrere winzige Linsen übereinander, dahinter ein Chip, der Licht in Ladung verwandelt.',
    tech: ['brille', 'fotografie', 'ccd'],
  },
  {
    id: 'lautsprecher',
    name: 'Lautsprecher',
    werkzeug: 'dreher',
    nach: ['akkustecker'],
    tut: 'Eine Spule im Magnetfeld bewegt eine Membran, im Kern wie im ersten Telefon.',
    tech: ['elektromagnet', 'telefon'],
  },
  {
    id: 'motor',
    name: 'Vibrationsmotor',
    werkzeug: 'dreher',
    nach: ['akkustecker'],
    tut: 'Ein Gewicht schwingt zwischen Magneten. Du spürst es als Antippen.',
    tech: ['elektromotor'],
  },
  {
    id: 'buchse',
    name: 'Ladebuchse',
    werkzeug: 'dreher',
    nach: ['akkustecker'],
    tut: 'Vergoldete Kontakte für Strom und Daten. Gold, weil es nicht anläuft.',
    tech: ['gold', 'stromnetz'],
  },
  {
    id: 'platine',
    name: 'Hauptplatine',
    werkzeug: 'pinzette',
    nach: ['kamera', 'displaykabel'],
    tut: 'Zehn und mehr Lagen Kupferbahnen, dazwischen Glasfaser und Harz. Sie verbindet alles mit allem.',
    tech: ['kupfer', 'ic'],
  },
  {
    id: 'haube',
    name: 'Abschirmung',
    werkzeug: 'spatel',
    nach: ['platine'],
    tut: 'Ein Blech, das Funkwellen der Chips einschließt, damit sie den Empfang nicht stören.',
    tech: ['funk'],
  },
  {
    id: 'prozessor',
    name: 'Prozessor',
    werkzeug: 'pinzette',
    nach: ['haube'],
    tut: 'Rechenkerne, Grafik und Rechenwerke für neuronale Netze auf einem Stück Silizium, kleiner als ein Fingernagel, mit vielen Milliarden Transistoren.',
    tech: ['transistor', 'mosfet', 'mikroprozessor', 'gpu', 'euv'],
  },
  {
    id: 'speicher',
    name: 'Speicher',
    werkzeug: 'pinzette',
    nach: ['haube'],
    tut: 'Eingesperrte Elektronen halten Bilder und Programme, auch ohne Strom.',
    tech: ['flash', 'transistor'],
  },
  {
    id: 'funk',
    name: 'Funkchip',
    werkzeug: 'pinzette',
    nach: ['haube'],
    tut: 'Mobilfunk, WLAN und die Signale der Navigationssatelliten laufen hier zusammen.',
    tech: ['funk', 'mobiltelefon', 'wlan', 'gps'],
  },
  {
    id: 'sensor',
    name: 'Lagesensor',
    werkzeug: 'pinzette',
    nach: ['haube'],
    tut: 'Eine Masse an Siliziumfedern, dünner als ein Haar. Sie merkt, wie du das Telefon hältst.',
    tech: ['mems', 'kompass'],
  },
  {
    id: 'gehaeuse',
    name: 'Gehäuse',
    werkzeug: 'finger',
    nach: ['prozessor', 'speicher', 'funk', 'sensor', 'akku', 'lautsprecher', 'motor', 'buchse'],
    tut: 'Aus einem Stück Aluminium gefräst. Das Metall war vor 1886 teurer als Silber.',
    tech: ['aluminium', 'drehbank'],
  },
];
export const TEIL = Object.fromEntries(TEILE.map((t) => [t.id, t])) as Record<TeilId, Bauteil>;

export type Antwort =
  { ok: true; text: string } | { ok: false; text: string; schaden?: 'glas' | 'brand' | 'kurzschluss' };
/** Beurteilt einen Handgriff: richtiges Werkzeug, richtige Reihenfolge */
export function versuche(id: TeilId, w: Werkzeug, fertig: ReadonlySet<TeilId>): Antwort {
  const t = TEIL[id];
  if (fertig.has(id)) return { ok: false, text: `${t.name}: schon erledigt.` };
  const fehlt = t.nach.filter((n) => !fertig.has(n));
  if (id === 'akku' && fehlt.length === 0 && (w === 'dreher' || w === 'pinzette'))
    return {
      ok: false,
      schaden: 'brand',
      text: 'Halt! Metall im Akku schließt ihn innen kurz. Eine angestochene Zelle kann in Sekunden brennen. Nimm Kunststoff.',
    };
  if (id === 'display' && !fehlt.length && w !== 'waerme')
    return {
      ok: false,
      schaden: 'glas',
      text: 'Das Glas knirscht. Der Kleber am Rand hält noch. Erst Wärme macht ihn weich.',
    };
  if (fehlt.length && !fertig.has('akkustecker') && fertig.has('display'))
    return {
      ok: false,
      schaden: 'kurzschluss',
      text: 'Der Akku ist noch angesteckt. Rutschst du jetzt ab, schließt du etwas kurz. Trenne ihn zuerst.',
    };
  if (fehlt.length) return { ok: false, text: `Noch nicht. Zuerst: ${TEIL[fehlt[0]!].name}.` };
  if (w !== t.werkzeug)
    return {
      ok: false,
      text: `${t.name}: Mit ${WERKZEUGNAMEN[w] === 'Finger' ? 'dem Finger' : w === 'waerme' ? 'Wärme und Saugnapf' : w === 'pinzette' ? 'der Pinzette' : `dem ${WERKZEUGNAMEN[w]}`} geht das nicht.`,
    };
  return { ok: true, text: t.tut };
}
/** Mögliche nächste Schritte */
export const offen = (fertig: ReadonlySet<TeilId>): TeilId[] =>
  TEILE.filter((t) => !fertig.has(t.id) && t.nach.every((n) => fertig.has(n))).map((t) => t.id);
