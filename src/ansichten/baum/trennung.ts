import type { EpochId } from '../../content/vocab.ts';

/**
 * Trennstellen für lange Namen auf den schmalen Knoten des Baums. Die Leinwand kennt keine
 * Silbentrennung; „~“ steht hier für eine mögliche Trennstelle und wird zu U+00AD.
 */
const ROH: Record<string, string> = {
  holzbau: 'Zusammen~gefügtes Holz von Kalambo',
  wachsguss: 'Wachs~ausschmelz~verfahren',
  perspektive: 'Zentral~perspektive',
  infinitesimal: 'Infinitesimal~rechnung',
  chronometer: 'Schiffs~chronometer',
  drehbank: 'Präzisions~drehbank',
  elektromagnet: 'Elektro~magnetismus',
  maxwell: 'Elektro~magnetische Wellen',
  lochkarte: 'Lochkarten~maschine',
  relativitaet: 'Relativitäts~theorie',
  fluessigrakete: 'Flüssigkeits~rakete',
  informationstheorie: 'Informations~theorie',
  programmiersprache: 'Programmier~sprache',
  touchscreen: 'Berührungs~bildschirm',
  lcd: 'Flüssigkristall~anzeige',
  gui: 'Grafische Benutzer~oberfläche',
  mrt: 'Kernspin~tomografie',
  gps: 'Satelliten~navigation',
  krankenhaus: 'Kranken~haus',
  verbrennungsmotor: 'Verbrennungs~motor',
  quantencomputer: 'Quanten~computer',
  windrad: 'Windkraft~anlage',
};
export const TRENNSTELLEN: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(ROH).map(([id, name]) => [id, name.replaceAll('~', '\u00AD')]),
);

/** Kurze Epochennamen in Silben, für zwei Zeilen über schmalen Spalten */
export const EPOCHENSILBEN: Partial<Record<EpochId, readonly string[]>> = {
  schlag: ['Homi', 'ninen'],
  gefuege: ['Alt', 'stein', 'zeit'],
  saat: ['Neo', 'li', 'thikum'],
  erz: ['Bronze', 'zeit'],
  wege: ['Mittel', 'alter'],
  druck: ['Renais', 'sance'],
  mass: ['For', 'schung'],
  band: ['Fließ', 'band'],
  rechnen: ['Com', 'puter'],
  orbit: ['Raum', 'fahrt'],
  netz: ['Digi', 'tal'],
};
