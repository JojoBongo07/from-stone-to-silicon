/**
 * Rohstoffe eines Smartphones. Fördermengen: U.S. Geological Survey, Mineral Commodity
 * Summaries 2025, Schätzungen für 2024 in den dort üblichen Einheiten. Gerechnet wird nur mit Anteilen.
 */
export type Land =
  | 'CN'
  | 'CD'
  | 'AU'
  | 'CL'
  | 'ID'
  | 'US'
  | 'RU'
  | 'ZA'
  | 'BR'
  | 'PE'
  | 'CA'
  | 'MX'
  | 'KR'
  | 'JP'
  | 'IN'
  | 'MM'
  | 'NG'
  | 'RW'
  | 'ZW'
  | 'AR'
  | 'VN'
  | 'PH'
  | 'MG'
  | 'MZ'
  | 'BO'
  | 'PL'
  | 'AE'
  | 'NO';
export const LAENDER: Record<Land, { name: string; ort: [number, number] }> = {
  CN: { name: 'China', ort: [103, 35] },
  CD: { name: 'DR Kongo', ort: [23.5, -3.5] },
  AU: { name: 'Australien', ort: [134, -25] },
  CL: { name: 'Chile', ort: [-70, -28] },
  ID: { name: 'Indonesien', ort: [117, -3] },
  US: { name: 'USA', ort: [-99, 39] },
  RU: { name: 'Russland', ort: [95, 62] },
  ZA: { name: 'Südafrika', ort: [24, -30] },
  BR: { name: 'Brasilien', ort: [-52, -11] },
  PE: { name: 'Peru', ort: [-75, -11] },
  CA: { name: 'Kanada', ort: [-105, 57] },
  MX: { name: 'Mexiko', ort: [-102, 23] },
  KR: { name: 'Südkorea', ort: [127.8, 36.4] },
  JP: { name: 'Japan', ort: [138, 36.5] },
  IN: { name: 'Indien', ort: [78, 22] },
  MM: { name: 'Myanmar', ort: [96, 21] },
  NG: { name: 'Nigeria', ort: [8, 9.5] },
  RW: { name: 'Ruanda', ort: [30.2, -2] },
  ZW: { name: 'Simbabwe', ort: [29.8, -19] },
  AR: { name: 'Argentinien', ort: [-65, -36] },
  VN: { name: 'Vietnam', ort: [106, 16] },
  PH: { name: 'Philippinen', ort: [122.5, 12.5] },
  MG: { name: 'Madagaskar', ort: [46.8, -19] },
  MZ: { name: 'Mosambik', ort: [38, -14] },
  BO: { name: 'Bolivien', ort: [-64.5, -17] },
  PL: { name: 'Polen', ort: [19.3, 52] },
  AE: { name: 'VAE', ort: [54, 24] },
  NO: { name: 'Norwegen', ort: [9, 61] },
};
export interface Rohstoff {
  id: string;
  /** Zeichen im Periodensystem */
  z: string;
  name: string;
  teil: string;
  wofuer: string;
  /** Welche Stufe die Mengen zählen */
  stufe: 'Bergbau' | 'Hütte' | 'Raffination';
  welt: number;
  laender: Partial<Record<Land, number>>;
  /** vom Gestein zum Bauteil */
  weg: string[];
}
export const ROHSTOFFE: Rohstoff[] = [
  {
    id: 'silizium',
    z: 'Si',
    name: 'Silizium',
    teil: 'Chips und Kamera',
    wofuer:
      'Träger fast aller Schaltkreise. Dasselbe Element wie im Feuerstein, nur auf etwa neun Neunen gereinigt.',
    stufe: 'Hütte',
    welt: 4600,
    laender: { CN: 3900, BR: 190, NO: 120, RU: 50, AU: 40, CA: 30 },
    weg: [
      'Quarzkies brechen',
      'Im Lichtbogenofen mit Kohle zu Rohsilizium reduzieren',
      'In ein Gas verwandeln und destillieren',
      'Als reines Polysilizium abscheiden',
      'Schmelzen und einen Einkristall ziehen',
      'In Scheiben sägen und polieren',
    ],
  },
  {
    id: 'kupfer',
    z: 'Cu',
    name: 'Kupfer',
    teil: 'Platine und Spulen',
    wofuer:
      'Leitet Strom besser als jedes andere Metall außer Silber. Die Platine enthält fast das gesamte Kupfer des Geräts.',
    stufe: 'Bergbau',
    welt: 23000,
    laender: { CL: 5300, CD: 3300, PE: 2600, CN: 1800, US: 1100, ID: 1100, RU: 930, AU: 800, MX: 700 },
    weg: [
      'Erz mit wenig Kupfer sprengen und mahlen',
      'Kupferteilchen im Schaumbad abtrennen',
      'Schmelzen und Schwefel ausblasen',
      'Mit Strom auf 99,99 Prozent reinigen',
      'Zu Folie walzen und Bahnen ätzen',
    ],
  },
  {
    id: 'gold',
    z: 'Au',
    name: 'Gold',
    teil: 'Kontakte',
    wofuer:
      'Läuft nie an. Rund 17 Milligramm stecken in einem Gerät und machen trotzdem fast drei Viertel seines Metallwerts aus.',
    stufe: 'Bergbau',
    welt: 3300,
    laender: { CN: 380, RU: 310, AU: 290, CA: 200, US: 160, MX: 130, ID: 100, PE: 100, ZA: 100 },
    weg: [
      'Gestein mit wenigen Gramm je Tonne mahlen',
      'Gold mit Zyanidlösung herauslösen',
      'An Aktivkohle binden und mit Strom abscheiden',
      'Zu Feingold schmelzen',
      'Als hauchdünne Schicht auf Kontakte bringen',
    ],
  },
  {
    id: 'lithium',
    z: 'Li',
    name: 'Lithium',
    teil: 'Akku',
    wofuer: 'Das leichteste Metall. Seine Ionen tragen die Ladung im Akku hin und her.',
    stufe: 'Bergbau',
    welt: 240000,
    laender: { AU: 88000, CL: 49000, CN: 41000, ZW: 22000, AR: 18000, BR: 10000, CA: 4300 },
    weg: [
      'Salzsole pumpen oder Erz aus dem Fels brechen',
      'Sole monatelang in der Sonne eindampfen, Erz rösten und laugen',
      'Als Karbonat oder Hydroxid ausfällen',
      'Mit Kobalt und Nickel zu Kathodenpulver brennen',
      'Auf Folie streichen und zur Zelle wickeln',
    ],
  },
  {
    id: 'kobalt',
    z: 'Co',
    name: 'Kobalt',
    teil: 'Akku',
    wofuer:
      'Hält das Kristallgitter der Kathode stabil. 15 bis 20 Prozent des kongolesischen Kobalts graben Menschen von Hand, oft ohne Schutz vor dem giftigen Staub.',
    stufe: 'Bergbau',
    welt: 290000,
    laender: { CD: 220000, ID: 28000, RU: 8700, CA: 4500, PH: 3800, AU: 3600, MG: 2600 },
    weg: [
      'Meist als Beifang aus Kupfer- oder Nickelerz gewinnen',
      'Mit Säure lösen',
      'Kobalt von Kupfer und Nickel trennen',
      'Zu Kobaltsalz raffinieren, größtenteils in China',
      'Mit Lithium zu Kathodenpulver brennen',
    ],
  },
  {
    id: 'graphit',
    z: 'C',
    name: 'Graphit',
    teil: 'Akku',
    wofuer: 'Nimmt beim Laden die Lithium-Ionen zwischen seinen Schichten auf.',
    stufe: 'Bergbau',
    welt: 1600000,
    laender: { CN: 1270000, MG: 89000, MZ: 75000, BR: 68000, IN: 27800, CA: 20000, RU: 20000, NO: 7000 },
    weg: [
      'Flockengraphit abbauen und aufschwemmen',
      'Zu runden Körnern mahlen',
      'Auf 99,95 Prozent reinigen',
      'Auf Kupferfolie streichen',
    ],
  },
  {
    id: 'aluminium',
    z: 'Al',
    name: 'Aluminium',
    teil: 'Gehäuse',
    wofuer:
      'Leicht, steif und gut zu fräsen. Es zu gewinnen kostet sehr viel Strom, es wieder einzuschmelzen nur einen Bruchteil.',
    stufe: 'Hütte',
    welt: 72000,
    laender: { CN: 43000, IN: 4200, RU: 3800, CA: 3300, AE: 2700, AU: 1500, NO: 1300, BR: 1100, US: 670 },
    weg: [
      'Bauxit abbauen',
      'Mit Natronlauge zu Tonerde reinigen',
      'In der Schmelze mit Strom zu Metall zerlegen',
      'Strangpressen',
      'Gehäuse aus dem Vollen fräsen',
    ],
  },
  {
    id: 'zinn',
    z: 'Sn',
    name: 'Zinn',
    teil: 'Lötstellen',
    wofuer:
      'Lötzinn verbindet jedes Bauteil mit der Platine. Vor 5000 Jahren machte dasselbe Metall aus Kupfer Bronze.',
    stufe: 'Bergbau',
    welt: 300000,
    laender: {
      CN: 69000,
      ID: 50000,
      MM: 34000,
      PE: 31000,
      BR: 29000,
      CD: 25000,
      BO: 21000,
      AU: 9900,
      NG: 7000,
      VN: 6700,
      RW: 3600,
    },
    weg: [
      'Zinnstein aus Sand und Fels waschen',
      'Mit Kohle schmelzen',
      'Reinigen',
      'Mit Silber und Kupfer zu Lötpaste mischen',
      'Im Ofen Tausende Lötstellen zugleich schmelzen',
    ],
  },
  {
    id: 'tantal',
    z: 'Ta',
    name: 'Tantal',
    teil: 'Platine',
    wofuer:
      'Speichert als Kondensator viel Ladung auf kleinstem Raum. Der Handel mit Coltan hat im Osten Kongos bewaffnete Gruppen mitfinanziert.',
    stufe: 'Bergbau',
    welt: 2100,
    laender: { CD: 880, NG: 390, RW: 350, BR: 210, CN: 76, MZ: 55, AU: 52, RU: 29 },
    weg: [
      'Coltan graben und waschen',
      'Mit Flusssäure Tantal und Niob trennen',
      'Zu feinstem Pulver reduzieren',
      'Zu porösen Klötzchen sintern',
    ],
  },
  {
    id: 'indium',
    z: 'In',
    name: 'Indium',
    teil: 'Display',
    wofuer:
      'Bildet mit Zinn eine Schicht, die Strom leitet und trotzdem durchsichtig ist. So spürt das Glas deinen Finger.',
    stufe: 'Raffination',
    welt: 1080,
    laender: { CN: 760, KR: 180, JP: 60, CA: 35, RU: 10 },
    weg: [
      'Als Spur in Zinkerz mitfördern',
      'Aus den Rückständen der Zinkhütte lösen',
      'Raffinieren und mit Zinnoxid sintern',
      'Im Vakuum hauchdünn auf Glas stäuben',
    ],
  },
  {
    id: 'gallium',
    z: 'Ga',
    name: 'Gallium',
    teil: 'Funkchip und Blitz',
    wofuer: 'Verstärkt Funksignale sparsamer als Silizium und lässt Leuchtdioden leuchten.',
    stufe: 'Raffination',
    welt: 100,
    laender: { CN: 99 },
    weg: [
      'Mit Bauxit fördern',
      'Aus der Lauge der Tonerdefabrik abscheiden',
      'Auf sechs bis sieben Neunen reinigen',
      'Als Kristall mit Arsen oder Stickstoff züchten',
    ],
  },
  {
    id: 'seltene',
    z: 'Nd',
    name: 'Seltene Erden',
    teil: 'Lautsprecher und Vibration',
    wofuer:
      'Neodym macht winzige Magnete stark genug für Klang und Vibration. In ihnen stecken 96 Prozent der Seltenen Erden des Geräts.',
    stufe: 'Bergbau',
    welt: 390000,
    laender: { CN: 270000, US: 45000, MM: 31000, AU: 13000, NG: 13000, IN: 2900, RU: 2500, MG: 2000 },
    weg: [
      'Erz aufschließen',
      'In Hunderten Stufen die fast gleichen Elemente trennen',
      'Zu Metall reduzieren',
      'Mit Eisen und Bor schmelzen, pressen, sintern',
      'Magnetisieren',
    ],
  },
  {
    id: 'wolfram',
    z: 'W',
    name: 'Wolfram',
    teil: 'Vibration und Chips',
    wofuer:
      'Fast so schwer wie Gold: das Gewicht, das beim Vibrieren schwingt. In Chips füllt es winzige Kontaktlöcher.',
    stufe: 'Bergbau',
    welt: 81000,
    laender: { CN: 67000, VN: 3400, RU: 2000, BO: 1600, RW: 1200, AU: 1000 },
    weg: [
      'Erz mahlen und anreichern',
      'Chemisch zu Wolframoxid reinigen',
      'Mit Wasserstoff zu Pulver reduzieren',
      'Pressen und sintern',
    ],
  },
  {
    id: 'nickel',
    z: 'Ni',
    name: 'Nickel',
    teil: 'Akku und Kontakte',
    wofuer: 'Bringt mehr Energie in die Kathode und trennt auf Kontakten das Gold vom Kupfer.',
    stufe: 'Bergbau',
    welt: 3700000,
    laender: { ID: 2200000, PH: 330000, RU: 210000, CA: 190000, CN: 120000, AU: 110000, BR: 77000, US: 8000 },
    weg: [
      'Rotes Tropengestein oder Sulfiderz abbauen',
      'Schmelzen oder unter Druck mit Säure laugen',
      'Zu Nickelsulfat reinigen',
      'Mit Kobalt und Mangan ausfällen',
    ],
  },
  {
    id: 'palladium',
    z: 'Pd',
    name: 'Palladium',
    teil: 'Platine',
    wofuer:
      'Steckt in kleinen Mengen in Kondensatoren und Kontakten und stellt rund ein Zehntel des Metallwerts.',
    stufe: 'Bergbau',
    welt: 190000,
    laender: { RU: 75000, ZA: 72000, CA: 15000, ZW: 15000, US: 8000 },
    weg: [
      'Mit Nickel- und Platinerz fördern',
      'Schmelzen und Edelmetalle sammeln',
      'In vielen Schritten trennen',
      'Als Paste oder Schicht auftragen',
    ],
  },
  {
    id: 'silber',
    z: 'Ag',
    name: 'Silber',
    teil: 'Lötstellen und Leitpaste',
    wofuer: 'Der beste Leiter überhaupt. Lötzinn enthält etwa drei Prozent davon.',
    stufe: 'Bergbau',
    welt: 25000,
    laender: {
      MX: 6300,
      CN: 3300,
      PE: 3100,
      PL: 1300,
      BO: 1300,
      CL: 1200,
      RU: 1200,
      US: 1100,
      AU: 1000,
      IN: 800,
      AR: 800,
      CA: 300,
    },
    weg: [
      'Meist mit Blei-, Zink- oder Kupfererz fördern',
      'Beim Raffinieren des Hauptmetalls abtrennen',
      'Auf 99,99 Prozent reinigen',
      'In Lot und Leitpaste mischen',
    ],
  },
];
export const ROH = Object.fromEntries(ROHSTOFFE.map((r) => [r.id, r]));
export const anteil = (r: Rohstoff, l: Land): number => (r.laender[l] ?? 0) / r.welt;
/** Größte Förderländer zuerst */
export const rang = (r: Rohstoff): [Land, number][] =>
  (Object.keys(r.laender) as Land[])
    .map((l): [Land, number] => [l, anteil(r, l)])
    .sort((a, b) => b[1] - a[1]);
/** Was vom Weltangebot bleibt, wenn Länder ausfallen */
export const rest = (r: Rohstoff, aus: ReadonlySet<Land>): number =>
  Math.max(0, 1 - [...aus].reduce((s, l) => s + anteil(r, l), 0));
export const knapp = (aus: ReadonlySet<Land>): Rohstoff[] => ROHSTOFFE.filter((r) => rest(r, aus) < 0.5);

/** Gold je Gerät in Gramm, Mittelwert nach Bookhagen u. a. 2020 */
export const GOLD_JE_GERAET = 0.01683;
/** Kilogramm Erz, aus dem bei `gehalt` Gramm je Tonne das Gold für `n` Geräte kommt */
export const erzFuer = (n: number, gehalt: number): number => ((GOLD_JE_GERAET * n) / gehalt) * 1000;

/** Weg vom Quarz zum Chip in richtiger Reihenfolge */
export const WEG_CHIP = [
  'Quarzkies brechen',
  'Im Lichtbogenofen zu Rohsilizium schmelzen',
  'Als Gas destillieren und rein abscheiden',
  'Einkristall aus der Schmelze ziehen',
  'In dünne Scheiben sägen und polieren',
  'Schaltung belichten, ätzen, dotieren',
  'Scheibe zerteilen und Chips verpacken',
] as const;
export const richtig = (folge: readonly number[]): boolean => folge.every((x, i) => x === i);
/** Wie viele Schritte stehen direkt hinter ihrem Vorgänger? */
export const passend = (folge: readonly number[]): number =>
  folge.filter((x, i) => (i === 0 ? x === 0 : folge[i - 1] === x - 1)).length;
