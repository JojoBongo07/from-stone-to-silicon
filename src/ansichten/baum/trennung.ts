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
