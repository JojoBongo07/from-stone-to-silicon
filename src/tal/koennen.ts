import type { ArbeitId, Bau, BauId, Bedingung, Koennen, Wirkung } from './typen.ts';

/**
 * Was die Menschen im Tal lernen können. Die Reihenfolge entspricht grob dem ersten Auftreten in der
 * Geschichte und dient den Nachbarn als Richtschnur; für das eigene Tal gelten nur die Bedingungen.
 * Kennungen stimmen mit dem Archiv überein, sonst nennt `archiv` den passenden Eintrag.
 */
const k = (id: string, stufe: Koennen['stufe'], muehe: number, arbeit: ArbeitId, braucht: Bedingung, w: Wirkung, mehr: Partial<Koennen> = {}): Koennen => ({ id, stufe, muehe, arbeit, braucht, w, ...mehr });

export const KOENNEN: readonly Koennen[] = [
  // ------------------------------------------------ was die Gruppe mitbringt
  k('steinwerkzeug', 1, 1, 'handwerk', { stoffe: ['feuerstein'] }, {}, { archiv: 'levallois' }),
  k('feuer', 1, 1, 'sammeln', {}, {}, { archiv: 'feuer-machen' }),
  k('speer', 1, 1, 'jagen', {}, {}),
  k('kleidung', 1, 1, 'jagen', {}, {}),
  // ------------------------------------------------ streifen
  k('schnur', 1, 2, 'sammeln', {}, { fischen: 1.1, handwerk: 1.12 }, { spur: { a: ['sammeln'] } }),
  k('schaeftung', 1, 2.4, 'handwerk', { k: ['schnur'], stoffe: ['feuerstein'] }, { werkzeug: 0.1, jagen: 1.12 }, { spur: { a: ['handwerk'] } }),
  k('nadel', 1, 2, 'jagen', { k: ['schnur'] }, { gesund: 0.06, wachstum: 0.01 }, { spur: { a: ['jagen'] } }),
  k('bildkunst', 1, 2.2, 'lehren', {}, { halt: 0.1, lehren: 1.2 }, { spur: { a: ['lehren'] } }),
  k('reibstein', 1, 2, 'sammeln', {}, { sammeln: 1.25 }, { spur: { a: ['sammeln'] } }),
  k('angelhaken', 1, 2, 'fischen', { k: ['schnur'], wasser: true }, { fischen: 1.4 }, { spur: { a: ['fischen'] } }),
  k('hund', 1, 2.4, 'jagen', {}, { jagen: 1.12, herden: 1.08 }, { spur: { a: ['jagen'], menschen: 34 } }),
  k('bogen', 2, 3, 'jagen', { k: ['schnur', 'schaeftung'] }, { jagen: 1.35 }, { spur: { a: ['jagen'] } }),
  k('boot', 2, 3, 'fischen', { k: ['schaeftung'], wasser: true }, { fischen: 1.25, handel: 1.25, erkunden: 1.35 }, { spur: { a: ['fischen'] } }),
  k('speicher', 1, 2.4, 'sammeln', { k: ['reibstein'] }, { vorrat: 0.35 }, { spur: { a: ['sammeln'] } }),
  k('keramik', 2, 3, 'handwerk', { k: ['feuer'], stoffe: ['ton'] }, { vorrat: 0.25, sammeln: 1.08, gesund: 0.03 }, { spur: { a: ['handwerk'], stoffe: ['ton'] } }),
  // ------------------------------------------------ bleiben
  k('ackerbau', 2, 4.5, 'felder', { k: ['reibstein'] }, {}, { spur: { a: ['sammeln'], menschen: 45 } }),
  k('viehhaltung', 2, 4, 'herden', { herde: true }, { wachstum: 0.008 }, { spur: { a: ['jagen'], menschen: 60 } }),
  k('steinbeil', 2, 3, 'rohstoffe', { k: ['schaeftung', 'reibstein'], stoffe: ['feuerstein'] }, { rohstoffe: 1.35, land: 1.3, werkzeug: 0.06 }, { spur: { a: ['rohstoffe'] } }),
  k('lehmziegel', 2, 3, 'bauen', { stoffe: ['ton'] }, { bauen: 1.35 }, { spur: { a: ['bauen'], stoffe: ['ton'] } }),
  k('fermentation', 2, 3, 'felder', { k: ['keramik', 'ackerbau'] }, { felder: 1.08, gesund: 0.04, halt: 0.05 }, { spur: { a: ['felder'] } }),
  k('kompost', 2, 3, 'felder', { k: ['ackerbau'] }, { felder: 1.06, erde: 0.016 }, { archiv: 'terra-preta', spur: { a: ['felder'] } }),
  k('webstuhl', 3, 4, 'handwerk', { k: ['schnur'], eines: [['ackerbau', 'viehhaltung']] }, { handwerk: 1.3, gesund: 0.04, handel: 1.1 }, { spur: { a: ['handwerk'] } }),
  k('toepferofen', 3, 4, 'handwerk', { k: ['keramik'], stoffe: ['ton'] }, { hitze: 1000, brennstoff: 1, handwerk: 1.1 }, { bau: 'ofenplatz', spur: { a: ['handwerk'] } }),
  k('kupfer', 2, 3, 'rohstoffe', { stoffe: ['kupfer'] }, { werkzeug: 0.04, handel: 1.1, halt: 0.02 }, { spur: { a: ['rohstoffe'], stoffe: ['kupfer'] } }),
  k('gold', 3, 3, 'handwerk', { stoffe: ['gold'] }, { handel: 1.25, halt: -0.03 }, { spur: { a: ['handwerk'], stoffe: ['gold'] } }),
  k('kerbstock', 2, 3, 'lehren', { k: ['speicher'] }, { handel: 1.12, halt: 0.03 }, { spur: { a: ['lehren'], menschen: 110 } }),
  k('toepferscheibe', 3, 3, 'handwerk', { k: ['keramik', 'steinbeil'], stoffe: ['ton'] }, { handwerk: 1.15 }, { spur: { a: ['handwerk'], menschen: 160 } }),
  k('bewaesserung', 3, 5, 'felder', { k: ['ackerbau'], wasser: true }, { land: 1.8, felder: 1.12 }, { bau: 'kanal', spur: { a: ['felder'], menschen: 160 } }),
  k('terrassen', 3, 4, 'felder', { k: ['ackerbau', 'steinbeil'] }, { land: 1.45, erde: 0.008 }, { archiv: 'trockenmauer', bau: 'terrassen', nur: ['hochland', 'kueste', 'savanne'], spur: { a: ['felder'] } }),
  k('pflug', 3, 4, 'felder', { k: ['ackerbau', 'viehhaltung'], zug: true }, { felder: 1.35, land: 1.25 }, { spur: { a: ['felder', 'herden'] } }),
  k('rad', 3, 5, 'handel', { k: ['steinbeil', 'viehhaltung'], zug: true }, { handel: 1.45, rohstoffe: 1.25 }, { spur: { a: ['rohstoffe'], menschen: 200 } }),
  k('segel', 3, 4, 'handel', { k: ['boot', 'webstuhl'], wasser: true }, { handel: 1.5, fischen: 1.12, erkunden: 1.3 }, { bau: 'hafen', spur: { a: ['handel'] } }),
  k('kupferverhuettung', 3, 6, 'handwerk', { k: ['toepferofen', 'kupfer'], stoffe: ['kupfer'], hitze: 1000 }, { werkzeug: 0.12, brennstoff: 1.5 }, { spur: { a: ['handwerk'], stoffe: ['kupfer'] } }),
  k('waage', 3, 3, 'handel', { k: ['kerbstock'] }, { handel: 1.2, versuchen: 1.04 }, { spur: { a: ['handel'] } }),
  k('kalender', 3, 4, 'lehren', { k: ['kerbstock', 'ackerbau'] }, { felder: 1.07, versuchen: 1.05, halt: 0.03 }, { spur: { a: ['lehren', 'felder'] } }),
  // ------------------------------------------------ Städte und Schrift
  k('bronze', 4, 6, 'handwerk', { k: ['kupferverhuettung'], stoffe: ['kupfer', 'zinn'], hitze: 1000 }, { werkzeug: 0.25, handel: 1.1, brennstoff: 0.5 }, { spur: { a: ['handwerk'], stoffe: ['kupfer'] } }),
  k('schrift', 4, 7, 'lehren', { k: ['kerbstock'] }, { lehren: 1.35, bewahren: 0.25, halt: 0.04, handel: 1.08 }, { archiv: 'keilschrift', spur: { a: ['lehren'], menschen: 380 } }),
  k('strasse', 3, 3, 'bauen', { k: ['steinbeil'] }, { handel: 1.25, halt: 0.03 }, { bau: 'strasse', spur: { a: ['handel'], menschen: 300 } }),
  k('kanalisation', 4, 4, 'bauen', { k: ['lehmziegel'], wasser: true }, { gesund: 0.2 }, { bau: 'wasserleitung', spur: { a: ['bauen'], menschen: 700 } }),
  k('glas', 4, 5, 'handwerk', { k: ['toepferofen'], stoffe: ['sand'], hitze: 1000 }, { handel: 1.12, brennstoff: 0.5 }, { spur: { a: ['handwerk'], stoffe: ['sand'] } }),
  k('eisen', 4, 7, 'handwerk', { k: ['toepferofen'], stoffe: ['eisenerz'], hitze: 1000 }, { werkzeug: 0.32, land: 1.2, brennstoff: 2.4, hitze: 1250 }, { bau: 'rennofen', spur: { a: ['handwerk'], stoffe: ['eisenerz'] } }),
  k('alphabet', 4, 4.5, 'lehren', { k: ['schrift'] }, { lehren: 1.25, bewahren: 0.08 }, { spur: { a: ['handel', 'lehren'] } }),
  k('muenze', 3, 3, 'handel', { k: ['waage'], eines: [['gold', 'bronze', 'kupferverhuettung']] }, { handel: 1.3, halt: -0.03 }, { spur: { a: ['handel'], menschen: 500 } }),
  k('stahl', 4, 6, 'handwerk', { k: ['eisen'], stoffe: ['eisenerz'], hitze: 1250 }, { werkzeug: 0.18, handel: 1.08, brennstoff: 0.5 }, { spur: { a: ['handwerk'] } }),
  k('heilkunst', 4, 5, 'lehren', { k: ['schrift'] }, { gesund: 0.09, halt: 0.03 }, { archiv: 'krankenhaus', bau: 'spital', spur: { a: ['lehren'], menschen: 900 } }),
  k('wassermuehle', 4, 5, 'handwerk', { eines: [['rad', 'toepferscheibe'], ['bronze', 'eisen']], wasser: true }, { handwerk: 1.25, felder: 1.08 }, { bau: 'muehle', spur: { a: ['handwerk'], menschen: 700 } }),
  k('papier', 4, 5, 'handwerk', { k: ['schrift', 'webstuhl'], wasser: true }, { lehren: 1.2, bewahren: 0.12 }, { spur: { a: ['handwerk', 'lehren'] } }),
  k('zahlen', 4, 5, 'lehren', { k: ['schrift'], eines: [['waage', 'kalender']] }, { versuchen: 1.12, handel: 1.06, bauen: 1.06 }, { archiv: 'zahl-null', spur: { a: ['lehren'] } }),
  k('bergbau', 4, 4.5, 'rohstoffe', { eines: [['bronze', 'eisen', 'kupferverhuettung']] }, { rohstoffe: 1.25 }, { bau: 'zeche', spur: { a: ['rohstoffe'], menschen: 700 } }),
  // ------------------------------------------------ Wege und Werkstätten
  k('gusseisen', 5, 7, 'handwerk', { k: ['eisen', 'wassermuehle'], stoffe: ['eisenerz'], hitze: 1250 }, { werkzeug: 0.1, brennstoff: 2.4, hitze: 1550 }, { bau: 'hochofen', spur: { a: ['handwerk'] } }),
  k('kompass', 4, 4, 'handel', { k: ['eisen'], stoffe: ['magnetit'] }, { handel: 1.25, erkunden: 1.3 }, { spur: { a: ['handel'], stoffe: ['magnetit'] } }),
  k('nutzpflanzen', 3, 4, 'felder', { k: ['ackerbau'], partner: 2 }, { land: 1.35, gesund: 0.04 }, { archiv: 'kolumbus-austausch', spur: { a: ['felder', 'handel'], menschen: 900 } }),
  k('schiesspulver', 4, 5, 'handwerk', { k: ['heilkunst', 'eisen'] }, { schutz: 0.4, halt: -0.04, rohstoffe: 1.08 }, { spur: { a: ['versuchen'], menschen: 1500 } }),
  k('raederuhr', 5, 6, 'handwerk', { k: ['zahlen'], eines: [['rad', 'toepferscheibe'], ['eisen', 'bronze']] }, { handwerk: 1.06, versuchen: 1.06 }, { spur: { a: ['handwerk', 'lehren'] } }),
  k('brille', 4, 5, 'handwerk', { k: ['glas'] }, { versuchen: 1.07, handwerk: 1.05 }, { spur: { a: ['handwerk'], menschen: 1200 } }),
  k('buchdruck', 5, 7, 'handwerk', { k: ['papier'], eines: [['bronze', 'gusseisen', 'kupferverhuettung']] }, { lehren: 1.5, versuchen: 1.25, bewahren: 0.35 }, { bau: 'druckerei', spur: { a: ['handwerk', 'lehren'] } }),
  k('fernrohr', 5, 6, 'versuchen', { k: ['brille'] }, { versuchen: 1.15 }, { spur: { a: ['versuchen'] } }),
  k('zeitschrift', 5, 7, 'versuchen', { k: ['buchdruck', 'zahlen'] }, { versuchen: 1.45, lehren: 1.1 }, { bau: 'akademie', spur: { a: ['versuchen', 'lehren'] } }),
  k('gravitation', 5, 7, 'versuchen', { k: ['zeitschrift', 'fernrohr'] }, { versuchen: 1.1, bauen: 1.12 }, { spur: { a: ['versuchen'] } }),
  k('vakuum', 5, 5, 'versuchen', { k: ['zeitschrift', 'glas'] }, { versuchen: 1.04 }, { spur: { a: ['versuchen'] } }),
  // ------------------------------------------------ Kohle und Dampf
  k('kokshochofen', 5, 6, 'handwerk', { k: ['gusseisen', 'bergbau'], stoffe: ['kohle'], hitze: 1550 }, { werkzeug: 0.08, handwerk: 1.08, rauch: 0.5 }, { spur: { a: ['handwerk', 'rohstoffe'], stoffe: ['kohle'] } }),
  k('dampfmaschine', 5, 9, 'handwerk', { k: ['vakuum', 'gusseisen', 'bergbau'], stoffe: ['kohle'] }, { handwerk: 1.6, rohstoffe: 1.6, rauch: 1 }, { bau: 'fabrik', spur: { a: ['rohstoffe'] } }),
  k('pockenimpfung', 5, 6, 'lehren', { k: ['zeitschrift'], herde: true }, { gesund: 0.16 }, { spur: { a: ['lehren'], menschen: 3000 } }),
  k('drehbank', 5, 6, 'handwerk', { k: ['raederuhr', 'gusseisen'] }, { handwerk: 1.35, werkzeug: 0.06 }, { spur: { a: ['handwerk'] } }),
  k('batterie', 5, 5, 'versuchen', { k: ['zeitschrift', 'kupferverhuettung'], stoffe: ['kupfer'] }, { versuchen: 1.04 }, { spur: { a: ['versuchen'] } }),
  k('lokomotive', 6, 7, 'handel', { k: ['dampfmaschine', 'drehbank'], stoffe: ['kohle'] }, { handel: 1.9, land: 1.15, rauch: 0.5 }, { bau: 'bahn', spur: { a: ['handel'] } }),
  k('elektromagnet', 5, 5, 'versuchen', { k: ['batterie', 'kompass'] }, { versuchen: 1.04 }, { spur: { a: ['versuchen'] } }),
  k('generator', 6, 7, 'handwerk', { k: ['elektromagnet', 'drehbank'] }, { handwerk: 1.1 }, { spur: { a: ['versuchen'] } }),
  k('telegraf', 5, 5, 'handel', { k: ['elektromagnet'] }, { handel: 1.25, versuchen: 1.08 }, { spur: { a: ['handel'] } }),
  k('boole', 5, 5, 'versuchen', { k: ['zahlen', 'zeitschrift'] }, { versuchen: 1.04 }, { spur: { a: ['versuchen', 'lehren'], k: ['drehbank'] } }),
  k('bessemer', 6, 6, 'handwerk', { k: ['kokshochofen', 'stahl'], stoffe: ['eisenerz'], hitze: 1550 }, { werkzeug: 0.2, bauen: 1.4, rauch: 0.4 }, { spur: { a: ['handwerk'] } }),
  k('keimtheorie', 5, 6, 'lehren', { k: ['zeitschrift', 'fernrohr'] }, { gesund: 0.25 }, { spur: { a: ['lehren'], menschen: 3000 } }),
  k('maxwell', 6, 6, 'versuchen', { k: ['elektromagnet', 'gravitation'] }, { versuchen: 1.05 }, { spur: { a: ['versuchen'] } }),
  k('periodensystem', 5, 6, 'versuchen', { k: ['batterie'] }, { versuchen: 1.08, handwerk: 1.08 }, { spur: { a: ['versuchen'] } }),
  // ------------------------------------------------ Strom und Massenfertigung
  k('verbrennungsmotor', 6, 7, 'handwerk', { k: ['drehbank', 'vakuum'], stoffe: ['erdoel'] }, { felder: 1.9, handel: 1.3, rohstoffe: 1.2, rauch: 0.8 }, { spur: { a: ['handwerk'], stoffe: ['erdoel'] } }),
  k('stromnetz', 6, 7, 'handwerk', { k: ['generator'], eines: [['dampfmaschine', 'wassermuehle']] }, { handwerk: 1.35, versuchen: 1.15, lehren: 1.12, rauch: 0.8 }, { bau: 'kraftwerk', spur: { a: ['handwerk'] } }),
  k('funk', 6, 6, 'handel', { k: ['maxwell', 'generator'] }, { handel: 1.15, halt: 0.04 }, { spur: { a: ['versuchen'] } }),
  k('elektronenroehre', 6, 6, 'handwerk', { k: ['funk', 'vakuum', 'stromnetz'] }, { versuchen: 1.1 }, { spur: { a: ['versuchen'] } }),
  k('haber-bosch', 6, 8, 'handwerk', { k: ['periodensystem', 'stahl', 'stromnetz'] }, { land: 2.6, felder: 1.5, rauch: 0.3 }, { spur: { a: ['felder'] } }),
  k('fliessband', 6, 6, 'handwerk', { k: ['drehbank', 'stromnetz'] }, { handwerk: 1.7, halt: -0.05 }, { spur: { a: ['handwerk'] } }),
  k('quantenmechanik', 6, 8, 'versuchen', { k: ['periodensystem', 'maxwell'] }, { versuchen: 1.08 }, { spur: { a: ['versuchen'], k: ['elektronenroehre'] } }),
  k('penicillin', 6, 6, 'lehren', { k: ['keimtheorie', 'periodensystem'] }, { gesund: 0.12 }, { spur: { a: ['versuchen'] } }),
  // ------------------------------------------------ Silizium
  k('computer', 6, 8, 'versuchen', { k: ['boole', 'elektronenroehre'] }, { versuchen: 1.35, handel: 1.1 }, { bau: 'labor', spur: { a: ['versuchen'] } }),
  k('czochralski', 6, 7, 'handwerk', { k: ['periodensystem', 'stromnetz'], stoffe: ['sand'], hitze: 1550 }, {}, { spur: { a: ['versuchen', 'handwerk'], stoffe: ['sand'] } }),
  k('transistor', 6, 9, 'versuchen', { k: ['quantenmechanik', 'czochralski', 'elektronenroehre'] }, { handwerk: 1.08, versuchen: 1.08 }, { spur: { a: ['versuchen'] } }),
  k('sonnenstrom', 6, 7, 'bauen', { k: ['czochralski', 'generator'] }, {}, { archiv: 'pv-skalierung', bau: 'windpark', spur: { a: ['versuchen'] } }),
  k('fotolithografie', 6, 7, 'handwerk', { k: ['fernrohr', 'periodensystem', 'buchdruck'] }, {}, { spur: { a: ['versuchen'], k: ['transistor'] } }),
  k('ic', 6, 12, 'handwerk', { k: ['transistor', 'fotolithografie', 'computer'], partner: 3 }, { handwerk: 1.4, versuchen: 1.4 }, { bau: 'reinraum', spur: { a: ['versuchen'] } }),
];
export const KOENNEN_NACH_ID: ReadonlyMap<string, Koennen> = new Map(KOENNEN.map((x) => [x.id, x]));
export const REIHENFOLGE: ReadonlyMap<string, number> = new Map(KOENNEN.map((x, i) => [x.id, i]));
export const MITGEBRACHT = ['steinwerkzeug', 'feuer', 'speer', 'kleidung'];

/** Mindestzahl an Menschen, damit genug von ihnen eine Fertigkeit weitertragen können, je Stufe */
export const MENSCHEN_JE_STUFE = [0, 0, 38, 130, 400, 1200, 2200] as const;

const b = (id: BauId, kosten: number, braucht: Bedingung, w: Wirkung = {}): Bau => ({ id, kosten, braucht, w });
/** Bauten: Aus einer Erfindung wird erst im Großen eine Lebensgrundlage */
export const BAUTEN: readonly Bau[] = [
  b('dorf', 5, { eines: [['speicher', 'keramik']], menschen: 40 }),
  b('steinkreis', 7, { menschen: 70 }, { halt: 0.12 }),
  b('ofenplatz', 4, { k: ['toepferofen'] }),
  b('kanal', 9, { k: ['bewaesserung'] }),
  b('terrassen', 9, { k: ['terrassen'] }),
  b('hafen', 8, { k: ['segel'] }),
  b('strasse', 8, { k: ['strasse'] }),
  b('rennofen', 6, { k: ['eisen'] }),
  b('schule', 9, { k: ['schrift'] }, { lehren: 1.35, versuchen: 1.08 }),
  b('muehle', 8, { k: ['wassermuehle'] }),
  b('wasserleitung', 14, { k: ['kanalisation'] }),
  b('spital', 11, { k: ['heilkunst'] }),
  b('hochofen', 14, { k: ['gusseisen'] }),
  b('druckerei', 10, { k: ['buchdruck'] }),
  b('akademie', 14, { k: ['zeitschrift'] }),
  b('zeche', 12, { k: ['bergbau'] }),
  b('fabrik', 20, { k: ['dampfmaschine'] }),
  b('bahn', 26, { k: ['lokomotive'] }),
  b('kraftwerk', 26, { k: ['stromnetz'] }),
  b('labor', 22, { k: ['computer'] }),
  b('windpark', 26, { k: ['sonnenstrom'] }),
  b('reinraum', 38, { k: ['ic'], partner: 3 }),
];
export const BAUTEN_NACH_ID: ReadonlyMap<BauId, Bau> = new Map(BAUTEN.map((x) => [x.id, x]));
