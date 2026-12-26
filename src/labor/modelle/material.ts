/**
 * Zwölf Werkstoffe mit gerundeten Kennwerten (nach Ashby 2011, Steine nach Domanski 1994). Der
 * Biegestreifen ist 20 cm weit gestützt, 1 cm breit und 4 mm dick.
 */
export type StoffId =
  | 'holz'
  | 'knochen'
  | 'feuerstein'
  | 'obsidian'
  | 'keramik'
  | 'kupfer'
  | 'bronze'
  | 'eisen'
  | 'stahl'
  | 'glas'
  | 'aluminium'
  | 'nylon';
export type Bruchart = 'sproede' | 'zaeh' | 'faser';
export type Hitzelage = 'fest' | 'weich' | 'fluessig' | 'kohle' | 'asche' | 'risse' | 'schaum' | 'kalk';
export interface Werkstoff {
  name: string;
  tech: string;
  /** g/cm³ */
  dichte: number;
  /** Eindruckhärte in GPa (Vickers) */
  hv: number;
  /** Elastizitätsmodul in GPa */
  e: number;
  /** Biegefestigkeit, bei zähen Stoffen Beginn der bleibenden Verformung, in MPa */
  fest: number;
  art: Bruchart;
  /** ungefähr ab wann Menschen ihn nutzten */
  jahr: number;
  /** Verhalten im Feuer: ab dieser Temperatur gilt die Lage */
  hitze: readonly (readonly [number, Hitzelage, string])[];
}
export const STOFFE: Record<StoffId, Werkstoff> = {
  holz: {
    name: 'Eschenholz',
    tech: 'holzbau',
    dichte: 0.68,
    hv: 0.04,
    e: 12,
    fest: 105,
    art: 'faser',
    jahr: -476000,
    hitze: [
      [270, 'kohle', 'verkohlt und brennt'],
      [650, 'asche', 'ist zu Asche verbrannt'],
    ],
  },
  knochen: {
    name: 'Knochen',
    tech: 'knochenwerkzeug',
    dichte: 2,
    hv: 0.5,
    e: 18,
    fest: 200,
    art: 'faser',
    jahr: -1500000,
    hitze: [
      [320, 'kohle', 'verkohlt'],
      [700, 'kalk', 'ist weiß gebrannt und mürbe'],
    ],
  },
  feuerstein: {
    name: 'Feuerstein',
    tech: 'lomekwi',
    dichte: 2.6,
    hv: 10.5,
    e: 72,
    fest: 110,
    art: 'sproede',
    jahr: -2600000,
    hitze: [[420, 'risse', 'zerspringt, weil Wasser im Stein verdampft']],
  },
  obsidian: {
    name: 'Obsidian',
    tech: 'steintransport',
    dichte: 2.4,
    hv: 6.2,
    e: 70,
    fest: 80,
    art: 'sproede',
    jahr: -1700000,
    hitze: [
      [850, 'weich', 'wird weich'],
      [1050, 'schaum', 'schäumt auf wie Bimsstein'],
    ],
  },
  keramik: {
    name: 'Keramik',
    tech: 'keramik',
    dichte: 1.9,
    hv: 2,
    e: 15,
    fest: 22,
    art: 'sproede',
    jahr: -18000,
    hitze: [[1180, 'weich', 'erweicht und verzieht sich']],
  },
  kupfer: {
    name: 'Kupfer',
    tech: 'kupfer',
    dichte: 8.9,
    hv: 1.1,
    e: 124,
    fest: 300,
    art: 'zaeh',
    jahr: -8700,
    hitze: [[1085, 'fluessig', 'ist geschmolzen']],
  },
  bronze: {
    name: 'Bronze',
    tech: 'bronze',
    dichte: 8.8,
    hv: 2.3,
    e: 110,
    fest: 520,
    art: 'zaeh',
    jahr: -3300,
    hitze: [
      [860, 'weich', 'wird teigig'],
      [990, 'fluessig', 'ist geschmolzen'],
    ],
  },
  eisen: {
    name: 'Schmiedeeisen',
    tech: 'eisen',
    dichte: 7.8,
    hv: 1.3,
    e: 205,
    fest: 230,
    art: 'zaeh',
    jahr: -1200,
    hitze: [[1538, 'fluessig', 'ist geschmolzen']],
  },
  stahl: {
    name: 'Gehärteter Stahl',
    tech: 'stahl',
    dichte: 7.8,
    hv: 7.4,
    e: 207,
    fest: 1400,
    art: 'zaeh',
    jahr: -400,
    hitze: [[1470, 'fluessig', 'ist geschmolzen']],
  },
  glas: {
    name: 'Fensterglas',
    tech: 'glas',
    dichte: 2.5,
    hv: 5.5,
    e: 70,
    fest: 50,
    art: 'sproede',
    jahr: -1500,
    hitze: [
      [640, 'weich', 'wird weich'],
      [1000, 'fluessig', 'fließt wie Honig'],
    ],
  },
  aluminium: {
    name: 'Aluminium',
    tech: 'aluminium',
    dichte: 2.7,
    hv: 1.05,
    e: 69,
    fest: 270,
    art: 'zaeh',
    jahr: 1886,
    hitze: [[640, 'fluessig', 'ist geschmolzen']],
  },
  nylon: {
    name: 'Nylon',
    tech: 'nylon',
    dichte: 1.14,
    hv: 0.1,
    e: 2.7,
    fest: 80,
    art: 'zaeh',
    jahr: 1935,
    hitze: [
      [260, 'fluessig', 'ist geschmolzen'],
      [430, 'kohle', 'verbrennt'],
    ],
  },
};
export const REIHE = Object.keys(STOFFE) as StoffId[];

// ------------------------------------------------------------- Ritzen
/** Eindruckhärte der Mohs-Minerale in GPa (Broz u. a. 2006) */
const MOHS: readonly (readonly [number, number])[] = [
  [1, 0.14],
  [2, 0.61],
  [3, 1.49],
  [4, 2],
  [5, 5.43],
  [6, 6.87],
  [7, 12.2],
  [8, 17.6],
  [9, 19.6],
  [10, 115],
];
export function mohs(hv: number): number {
  if (hv <= MOHS[0]![1]) return 1;
  for (let i = 1; i < MOHS.length; i++) {
    const [m0, a] = MOHS[i - 1]!,
      [m1, b] = MOHS[i]!;
    if (hv <= b) return m0 + ((m1 - m0) * Math.log(hv / a)) / Math.log(b / a);
  }
  return 10;
}
/** 1: a ritzt b, −1: b ist härter, 0: beide bekommen Spuren */
export function ritzt(a: StoffId, b: StoffId): 1 | 0 | -1 {
  const q = STOFFE[a].hv / STOFFE[b].hv;
  return q > 1.12 ? 1 : q < 1 / 1.12 ? -1 : 0;
}

// ------------------------------------------------------------- Biegen
const L = 0.2,
  B = 0.01,
  H = 0.004,
  G = 9.81;
export const TIEFSTE = 62;
/** Last in Kilogramm, bei der der Stoff bricht oder sich bleibend verformt */
export const grenzlast = (id: StoffId): number => (STOFFE[id].fest * 1e6 * 2 * B * H * H) / (3 * L) / G;
const nachgiebig = (id: StoffId): number =>
  ((G * L ** 3) / (48 * STOFFE[id].e * 1e9 * ((B * H ** 3) / 12))) * 1000;
export interface Biegung {
  /** Durchbiegung in Millimetern */
  mm: number;
  /** davon bleibend, wenn man entlastet */
  bleibt: number;
  lage: 'haelt' | 'verbogen' | 'gebrochen';
}
/** Verhalten beim ersten Belasten bis `kg` */
export function biege(id: StoffId, kg: number): Biegung {
  const s = STOFFE[id],
    grenze = grenzlast(id),
    c = nachgiebig(id),
    f = kg / grenze;
  if (s.art === 'sproede')
    return f < 1
      ? { mm: c * kg, bleibt: 0, lage: 'haelt' }
      : { mm: c * grenze, bleibt: 0, lage: 'gebrochen' };
  if (s.art === 'faser') {
    const mm = c * kg * (1 + 0.55 * Math.max(0, f - 0.6) ** 1.5 * 2);
    return f < 1
      ? { mm, bleibt: Math.max(0, mm - c * kg) * 0.5, lage: 'haelt' }
      : { mm: c * grenze * 1.28, bleibt: 0, lage: 'gebrochen' };
  }
  if (f <= 1) return { mm: Math.min(TIEFSTE, c * kg), bleibt: 0, lage: 'haelt' };
  // Ab hier fließt der Querschnitt, bei der anderthalbfachen Last gibt er ganz nach
  const zu = (f - 1) / 0.5,
    mm = Math.min(TIEFSTE, c * kg + (zu < 1 ? 7 * zu + 24 * zu ** 3 : TIEFSTE));
  return { mm, bleibt: Math.max(0, mm - Math.min(c * kg, c * grenze * 1.2)), lage: 'verbogen' };
}
/** Federarbeit je Gramm bis zur Grenze: Maß für einen guten Bogen */
export const federarbeit = (id: StoffId): number =>
  (STOFFE[id].fest ** 2 / (18 * STOFFE[id].e * 1000 * STOFFE[id].dichte)) * 1000;
/** Last hinter einem Regler von 0 bis 100 */
export const lastVon = (r: number): number => 0.25 * (Math.exp(r / 16.6) - 1);
export const verlauf = (id: StoffId, bis: number, n = 60): [number, number][] => {
  const aus: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const kg = (bis * i) / n,
      q = biege(id, kg);
    aus.push([q.mm, kg]);
    if (q.lage === 'gebrochen') {
      aus[aus.length - 1] = [q.mm, grenzlast(id)];
      break;
    }
  }
  return aus;
};

// ------------------------------------------------------------- Erhitzen
export function imFeuer(id: StoffId, grad: number): { lage: Hitzelage; text: string } {
  let aus: { lage: Hitzelage; text: string } = {
    lage: 'fest',
    text: grad > 540 ? 'glüht und bleibt fest' : 'bleibt fest',
  };
  for (const [ab, lage, text] of STOFFE[id].hitze) if (grad >= ab) aus = { lage, text };
  return aus;
}
export const FEUER: readonly { bis: number; name: string; tech: string }[] = [
  { bis: 850, name: 'Lagerfeuer', tech: 'feuernutzung' },
  { bis: 1080, name: 'Töpferofen', tech: 'toepferofen' },
  { bis: 1290, name: 'Rennofen mit Blasebalg', tech: 'eisen' },
  { bis: 1560, name: 'Hochofen', tech: 'gusseisen' },
  { bis: 1700, name: 'Stahlwerk', tech: 'bessemer' },
];
export const feuerFuer = (grad: number): (typeof FEUER)[number] =>
  FEUER.find((f) => grad <= f.bis) ?? FEUER.at(-1)!;

// ------------------------------------------------------------- Aufträge
export interface Auftrag {
  id: string;
  was: string;
  gut: StoffId[];
  /** Forderungen der Reihe nach; die erste verletzte erklärt, warum ein Stoff ausscheidet */
  muss: readonly (readonly [(s: Werkstoff, id: StoffId) => boolean, string])[];
  warum: string;
}
export const AUFTRAEGE: Auftrag[] = [
  {
    id: 'nadel',
    was: 'Nähnadel der Eiszeit',
    gut: ['knochen'],
    muss: [
      [(s) => s.jahr <= -40000, 'Diesen Stoff kannte vor 40 000 Jahren niemand.'],
      [(s) => s.art !== 'sproede', 'So dünn geschlagen bricht er beim ersten Stich.'],
      [(s) => s.hv > 0.2, 'Zu weich. Die Spitze staucht sich im Leder.'],
    ],
    warum: 'Knochen ist zäh, lässt sich mit Stein schnitzen und dünn schleifen.',
  },
  {
    id: 'bogen',
    was: 'Jagdbogen',
    gut: ['holz'],
    muss: [
      [(s) => s.art !== 'sproede', 'Bricht, bevor er sich spürbar biegt.'],
      [(s) => s.e > 6, 'Zu weich. Er lässt sich spannen, schnellt aber kraftlos zurück.'],
      [(s) => s.fest / s.e > 6, 'Federt kaum und bleibt krumm.'],
      [
        (s) => s.dichte < 5,
        'Federt gut, wiegt aber mehr als elfmal so viel wie Holz. Der Bogen müsste vor allem sich selbst beschleunigen.',
      ],
      [(_, id) => id !== 'knochen', 'Federt gut, doch in dieser Länge wächst kein Knochen.'],
    ],
    warum: 'Auf sein Gewicht gerechnet speichert Holz so viel Schwung wie gehärteter Stahl.',
  },
  {
    id: 'skalpell',
    was: 'Schärfste Klinge',
    gut: ['obsidian'],
    muss: [
      [(s) => s.hv > 5, 'Zu weich für eine feine Schneide.'],
      [(s) => s.art === 'sproede', 'Wird sehr scharf und bleibt es lange. Noch feiner bricht nur ein Glas.'],
      [(s) => s.hv > 6, 'Fast. Frisch gebrochenes Glas schneidet ähnlich fein, ist aber weicher.'],
      [(_, id) => id !== 'feuerstein', 'Fast. Feuerstein ist härter, seine Kante aber körniger.'],
    ],
    warum:
      'Obsidian ist vulkanisches Glas ohne Körner. Seine Bruchkanten sind viel feiner als geschliffener Stahl.',
  },
  {
    id: 'topf',
    was: 'Topf über offenem Feuer',
    gut: ['keramik', 'kupfer', 'bronze', 'eisen', 'stahl'],
    muss: [
      [(s) => s.hitze[0]![0] >= 850, 'Übersteht das Feuer nicht.'],
      [(_, id) => id !== 'obsidian', 'Hält die Hitze aus, springt aber beim ungleichen Erwärmen.'],
    ],
    warum: 'Hält die Glut aus. Metall verteilt die Wärme besser, Ton ist billiger.',
  },
  {
    id: 'fluegel',
    was: 'Flugzeugflügel',
    gut: ['aluminium'],
    muss: [
      [(s) => s.art !== 'sproede', 'Ein Riss, und der Flügel ist ab.'],
      [(s) => s.dichte < 5, 'Fest genug, aber zu schwer.'],
      [(s) => s.e > 6, 'Zu weich. Der Flügel würde flattern.'],
      [
        (_, id) => id !== 'holz',
        'Damit flogen die ersten Flugzeuge. Holz arbeitet aber mit der Feuchte und fault.',
      ],
      [(_, id) => id !== 'knochen', 'Leicht und zäh, bei Vögeln bewährt. Bleche gibt es daraus keine.'],
    ],
    warum: 'Leicht, zäh und in großen Blechen zu haben.',
  },
];
export function pruefe(a: Auftrag, id: StoffId): { gut: boolean; text: string } {
  if (a.gut.includes(id)) return { gut: true, text: a.warum };
  return { gut: false, text: a.muss.find(([f]) => !f(STOFFE[id], id))?.[1] ?? 'Es gibt einen besseren.' };
}
