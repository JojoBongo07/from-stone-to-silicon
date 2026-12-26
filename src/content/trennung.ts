/**
 * Trennstellen für lange Wörter in Namen und Titeln; „~“ steht für eine mögliche Trennstelle und wird zu U+00AD.
 *
 * Überschriften trennt ein Browser nur, wenn er ein deutsches Wörterbuch mitbringt, und die Leinwand des Baums kennt
 * gar keine Silbentrennung. Mit diesen Fugen passt jeder Titel überall in seine Spalte und trennt dort, wo auch ein
 * Mensch trennen würde. Ein Test verlangt einen Eintrag für jedes Titelwort ab zwölf Buchstaben.
 *
 * Es sind bewusst wenige: Der Browser trennt an der letzten Stelle, die noch passt, aus „Zentral-perspektive“ würde mit
 * mehr Fugen „Zentralperspek-tive“. Eine Spalte für Namen braucht deshalb mindestens 8,5rem.
 */
const FUGEN = `
Altstein~zeit Antibaby~pille Ausleger~kanu Austausch~bare Benutzer~oberfläche Beobach~tende
Berührungs~bildschirm Computer~zeitalter Dampf~maschine Dampf~turbine Destil~lation Drucker~presse
Elektronen~röhre Elektro~magnetische Elektro~magnetismus Elektro~motor Elek~trisches Erdbeben~anzeiger
Flüssigkeits~rakete Flüssig~kristall~anzeige Foto~lithografie Geschlif~fenes Goldschmiede~kunst Grafik~prozessor
Helio~zentrisches Hiero~glyphen Hochsee~dschunke Hoch~kulturen Höhlen~bilder Industrie~roboter Indus~trielle
Infinitesimal~rechnung Informations~theorie Inte~grierter Kälte~maschine Kammer~schleuse Kanali~sation
Kernkraft~werk Kernspin~tomografie Kern~spaltung Klima~wandels Knochen~flöte Knochen~werkzeuge Koks~hochofen
Kolumbia~nischer Korn~speicher Kranken~haus Kristall~ziehen Kupfer~verhüttung Lochkarten~maschine
Massen~produktion Material~vergleich Mikro~mechanik Mikro~prozessor Mobil~telefon Neoli~thische öffent~lichem
Perioden~system Persön~licher Pocken~impfung Präzisions~drehbank Programmier~sprache Pyramiden~bau
Quanten~computer Quanten~mechanik Rechen~maschine Rechen~schieber Relativitäts~theorie Revolu~tionen
Röntgen~strahlen Salz~gewinnung Satelliten~navigation Schalt~algebra Schieß~pulver Schiffs~chronometer
Schmuck~perlen Smart~phone Speer~schleuder Speicher~programm Spinn~maschinen Sprach~modell Stein~werkzeuge
Stellenwert~system Strahl~triebwerk Such~maschine Terrassen~felder Thermo~dynamik Töpfer~scheibe Turing~maschine
Verbrennungs~motor Verschlüs~selung Wachs~aus~schmelz~verfahren Wasch~maschine Wasser~fahrzeug Wasser~schraube
Wechsel~strom Weltraum~teleskop Wieder~verwendbare Windkraft~anlage Wissen~schaftliche Zentral~perspektive
Zusammen~gefügtes Zusammen~gesetzte Zweikammer~ofen`;

const WOERTER = new Map(
  FUGEN.trim()
    .split(/\s+/)
    .map((w) => [w.replaceAll('~', ''), w.replaceAll('~', '\u00AD')]),
);
/** Alle Wörter mit Trennstelle, für die Prüfung */
export const TRENNBARE = [...WOERTER.keys()];

/** Derselbe Text mit weichen Trennstellen in den langen Wörtern */
export const trennbar = (text: string): string => text.replace(/\p{L}{6,}/gu, (w) => WOERTER.get(w) ?? w);
