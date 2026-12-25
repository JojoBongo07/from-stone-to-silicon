import type { Welt, WeltId } from './typen.ts';

/**
 * Vier Täler mit verschiedenen Voraussetzungen. Sie sind erfunden, ihre Ausstattung folgt aber echten
 * Landschaften. So wird sichtbar, warum dieselbe Technik an einem Ort früh und am anderen gar nicht entstand.
 */
export const WELTEN: Record<WeltId, Welt> = {
  // Vorbild: Hügelland und Flussebenen Westasiens
  aue: {
    id: 'aue',
    pflanzen: 78, wild: 62, fisch: 46, land: 420, weide: 170,
    herde: true, zug: true, salz: 0.02, duerre: 0.11, flut: 0.06,
    orte: [
      { id: 'fluss', stoffe: [], weit: 0, platz: 0 },
      { id: 'eichenhuegel', stoffe: [], weit: 0, platz: 1 },
      { id: 'steppe', stoffe: [], weit: 0, platz: 2 },
      { id: 'feuersteinhang', stoffe: ['feuerstein'], weit: 0, platz: 3 },
      { id: 'tonbank', stoffe: ['ton'], weit: 1, platz: 4 },
      { id: 'salzquelle', stoffe: ['salz'], weit: 2.2, platz: 5 },
      { id: 'sandbank', stoffe: ['sand'], weit: 3.6, platz: 6 },
      { id: 'kupferberg', stoffe: ['kupfer'], weit: 5, platz: 7 },
      { id: 'kalkfelsen', stoffe: ['kalk'], weit: 7.5, platz: 8 },
      { id: 'roterhuegel', stoffe: ['eisenerz'], weit: 10, platz: 9 },
      { id: 'erdpech', stoffe: ['erdoel'], weit: 14, platz: 10 },
      { id: 'schwarzerhang', stoffe: ['kohle'], weit: 18, platz: 11 },
    ],
    nachbarn: [
      { id: 'passleute', weit: 6, weg: 0.7, stoffe: ['zinn', 'magnetit'], stark: ['kupfer', 'kupferverhuettung', 'bronze', 'eisen', 'stahl'], tempo: 0.72 },
      { id: 'unterlauf', weit: 9, weg: 1.1, stoffe: ['salz', 'gold'], stark: ['bewaesserung', 'kerbstock', 'schrift', 'segel', 'kanalisation', 'zahlen'], tempo: 0.8 },
      { id: 'reiter', weit: 15, weg: 1.7, stoffe: ['zinn', 'gold'], stark: ['viehhaltung', 'rad', 'papier', 'kompass', 'gusseisen', 'schiesspulver'], tempo: 0.74 },
    ],
    archiv: { ackerbau: 'ackerbau', schrift: 'keilschrift', terrassen: 'trockenmauer' },
  },
  // Vorbild: Anden und mexikanisches Hochland. Kein Zugtier, dafür Zinn, Gold und Obsidian
  hochland: {
    id: 'hochland',
    pflanzen: 82, wild: 56, fisch: 24, land: 330, weide: 120,
    herde: true, zug: false, salz: 0.004, duerre: 0.13, flut: 0.02,
    orte: [
      { id: 'bergsee', stoffe: [], weit: 0, platz: 0 },
      { id: 'grashang', stoffe: [], weit: 0, platz: 2 },
      { id: 'nebelwald', stoffe: [], weit: 0, platz: 1 },
      { id: 'obsidianfeld', stoffe: ['feuerstein'], weit: 0, platz: 3 },
      { id: 'tonbank', stoffe: ['ton'], weit: 1, platz: 4 },
      { id: 'goldbach', stoffe: ['gold'], weit: 2.6, platz: 6 },
      { id: 'kupferader', stoffe: ['kupfer'], weit: 4.2, platz: 7 },
      { id: 'salzsee', stoffe: ['salz'], weit: 5.4, platz: 5 },
      { id: 'zinnader', stoffe: ['zinn'], weit: 7.5, platz: 9 },
      { id: 'kalkfelsen', stoffe: ['kalk', 'sand'], weit: 10, platz: 8 },
      { id: 'eisenberg', stoffe: ['eisenerz', 'magnetit'], weit: 15, platz: 10 },
      { id: 'schwarzerhang', stoffe: ['kohle'], weit: 19, platz: 11 },
    ],
    nachbarn: [
      { id: 'kuestenstreifen', weit: 5, weg: 0.8, stoffe: ['salz', 'sand'], stark: ['webstuhl', 'boot', 'segel', 'bewaesserung', 'gold'], tempo: 0.74 },
      { id: 'regenwald', weit: 8.5, weg: 1.1, stoffe: ['ton'], stark: ['keramik', 'kompost', 'heilkunst', 'kalender'], tempo: 0.66 },
      { id: 'jenseits', weit: 17, weg: 1.7, stoffe: ['eisenerz', 'erdoel', 'magnetit'], stark: ['rad', 'eisen', 'stahl', 'glas', 'papier', 'buchdruck', 'schiesspulver', 'kompass'], tempo: 0.86 },
    ],
    archiv: { ackerbau: 'mais', schrift: 'maya-schrift', kerbstock: 'quipu', terrassen: 'trockenmauer' },
  },
  // Vorbild: Inselwelt Südostasiens und Japans. Viel Fisch, Eisensand, kein Kupfer
  kueste: {
    id: 'kueste',
    pflanzen: 70, wild: 40, fisch: 135, land: 270, weide: 70,
    herde: true, zug: false, salz: 0, duerre: 0.06, flut: 0.1,
    orte: [
      { id: 'riff', stoffe: [], weit: 0, platz: 0 },
      { id: 'kuestenwald', stoffe: [], weit: 0, platz: 1 },
      { id: 'lichtung', stoffe: [], weit: 0, platz: 2 },
      { id: 'steinkliff', stoffe: ['feuerstein'], weit: 0, platz: 3 },
      { id: 'salzpfannen', stoffe: ['salz'], weit: 1, platz: 5 },
      { id: 'tonbank', stoffe: ['ton'], weit: 2, platz: 4 },
      { id: 'korallenkalk', stoffe: ['kalk'], weit: 3.5, platz: 8 },
      { id: 'schwarzerstrand', stoffe: ['eisenerz', 'magnetit'], weit: 5.5, platz: 9 },
      { id: 'quarzstrand', stoffe: ['sand'], weit: 8, platz: 6 },
      { id: 'schwarzerhang', stoffe: ['kohle'], weit: 14, platz: 11 },
      { id: 'erdpech', stoffe: ['erdoel'], weit: 18, platz: 10 },
    ],
    nachbarn: [
      { id: 'inselleute', weit: 3.5, weg: 0.7, stoffe: ['feuerstein', 'gold'], stark: ['boot', 'segel', 'kompost', 'kalender'], tempo: 0.68 },
      { id: 'festland', weit: 8, weg: 1.2, stoffe: ['kupfer', 'zinn'], stark: ['bronze', 'schrift', 'papier', 'gusseisen', 'kompass', 'schiesspulver', 'buchdruck', 'kanalisation'], tempo: 0.84 },
      { id: 'gewuerzhaendler', weit: 13, weg: 1.6, stoffe: ['kupfer', 'gold'], stark: ['zahlen', 'glas', 'stahl', 'webstuhl', 'muenze', 'heilkunst'], tempo: 0.76 },
    ],
    archiv: { ackerbau: 'reis', schrift: 'orakelschrift', terrassen: 'trockenmauer' },
  },
  // Vorbild: Waldsavanne Westafrikas. Eisenerz überall, Kupfer und Salz nur im Fernhandel
  savanne: {
    id: 'savanne',
    pflanzen: 84, wild: 74, fisch: 34, land: 380, weide: 130,
    herde: true, zug: false, salz: 0.003, duerre: 0.13, flut: 0.04,
    orte: [
      { id: 'fluss', stoffe: [], weit: 0, platz: 0 },
      { id: 'galeriewald', stoffe: [], weit: 0, platz: 1 },
      { id: 'grasland', stoffe: [], weit: 0, platz: 2 },
      { id: 'steinfeld', stoffe: ['feuerstein'], weit: 0, platz: 3 },
      { id: 'termitenhuegel', stoffe: ['ton'], weit: 1, platz: 4 },
      { id: 'roteerde', stoffe: ['eisenerz'], weit: 2.4, platz: 9 },
      { id: 'goldsand', stoffe: ['gold'], weit: 4, platz: 7 },
      { id: 'zinnkies', stoffe: ['zinn'], weit: 6.5, platz: 5 },
      { id: 'quarzbank', stoffe: ['sand'], weit: 9, platz: 6 },
      { id: 'kalkfelsen', stoffe: ['kalk'], weit: 12, platz: 8 },
      { id: 'schwarzerhang', stoffe: ['kohle'], weit: 17, platz: 11 },
      { id: 'erdpech', stoffe: ['erdoel'], weit: 20, platz: 10 },
    ],
    nachbarn: [
      { id: 'seeufer', weit: 4, weg: 0.7, stoffe: ['ton', 'sand'], stark: ['keramik', 'angelhaken', 'boot', 'viehhaltung', 'webstuhl'], tempo: 0.7 },
      { id: 'waldleute', weit: 7, weg: 1, stoffe: ['gold'], stark: ['steinbeil', 'eisen', 'kompost', 'heilkunst', 'glas'], tempo: 0.7 },
      { id: 'karawanen', weit: 11, weg: 1.5, stoffe: ['salz', 'kupfer', 'magnetit'], stark: ['rad', 'schrift', 'alphabet', 'papier', 'zahlen', 'muenze', 'kompass', 'bronze'], tempo: 0.84 },
    ],
    archiv: { ackerbau: 'ackerbau', schrift: 'alphabet', eisen: 'eisen-afrika', terrassen: 'trockenmauer' },
  },
};
export const WELT_REIHE: readonly WeltId[] = ['aue', 'savanne', 'kueste', 'hochland'];
