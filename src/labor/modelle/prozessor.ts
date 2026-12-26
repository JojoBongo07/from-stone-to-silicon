/**
 * Kleine Akkumulatormaschine nach von Neumanns Bauplan: Programm und Daten liegen als Zahlen im
 * selben Speicher. 16 Zellen zu 8 Bit, die oberen vier Bits sind der Befehl, die unteren die Adresse.
 */
export const ZELLEN = 16;
export const BEFEHLE = [
  { code: 0, name: 'HALT', adresse: false, tut: 'Der Prozessor bleibt stehen.' },
  { code: 1, name: 'LADE', adresse: true, tut: 'holt die Zahl aus der Zelle in den Akku' },
  { code: 2, name: 'SPEICHERE', adresse: true, tut: 'legt den Akku in der Zelle ab' },
  { code: 3, name: 'ADDIERE', adresse: true, tut: 'zählt die Zelle zum Akku dazu' },
  { code: 4, name: 'ZIEH AB', adresse: true, tut: 'zieht die Zelle vom Akku ab' },
  { code: 5, name: 'SPRINGE', adresse: true, tut: 'macht bei der Zelle weiter' },
  { code: 6, name: 'WENN NULL', adresse: true, tut: 'springt nur, wenn der Akku null ist' },
  { code: 7, name: 'AUSGABE', adresse: false, tut: 'zeigt den Akku an' },
] as const;
export type Phase = 'holen' | 'deuten' | 'tun';
/** Orte, zwischen denen ein Wert wandert */
export type Ort = `s${number}` | 'akku' | 'befehl' | 'zaehler' | 'rechenwerk' | 'ausgabe';
export interface Bewegung {
  von: Ort;
  nach: Ort;
  wert: number;
  text: string;
}
export interface Maschine {
  speicher: number[];
  zaehler: number;
  akku: number;
  befehl: number;
  /** nächster Teilschritt */
  phase: Phase;
  halt: boolean;
  aus: number[];
  /** ausgeführte Befehle */
  befehle: number;
  addiert: number;
  letzte: Bewegung | null;
}
export const kodiere = (code: number, adresse = 0): number => code * 16 + (adresse & 15);
export const zerlege = (w: number): { code: number; adresse: number } => ({ code: w >> 4, adresse: w & 15 });
export function klartext(w: number): string {
  const { code, adresse } = zerlege(w),
    b = BEFEHLE[code];
  return !b ? String(w) : b.adresse ? `${b.name} ${adresse}` : b.name;
}
export const starte = (programm: number[]): Maschine => ({
  speicher: Array.from({ length: ZELLEN }, (_, i) => (programm[i] ?? 0) & 255),
  zaehler: 0,
  akku: 0,
  befehl: 0,
  phase: 'holen',
  halt: false,
  aus: [],
  befehle: 0,
  addiert: 0,
  letzte: null,
});

/** Führt einen Teilschritt aus und liefert die neue Maschine */
export function schritt(m: Maschine): Maschine {
  if (m.halt) return m;
  const n: Maschine = { ...m, speicher: [...m.speicher], aus: [...m.aus] };
  const { code, adresse } = zerlege(n.befehl);
  const zelle = `s${adresse}` as Ort;
  if (m.phase === 'holen') {
    n.befehl = n.speicher[n.zaehler]!;
    n.letzte = {
      von: `s${n.zaehler}`,
      nach: 'befehl',
      wert: n.befehl,
      text: `Holen: Der Zähler steht auf ${n.zaehler}. Der Inhalt der Zelle ${n.zaehler} kommt ins Befehlsregister.`,
    };
    n.phase = 'deuten';
    return n;
  }
  if (m.phase === 'deuten') {
    const alt = n.zaehler;
    n.zaehler = (n.zaehler + 1) % ZELLEN;
    n.letzte = {
      von: 'befehl',
      nach: 'zaehler',
      wert: n.befehl,
      text: `Deuten: ${n.befehl} heißt ${BEFEHLE[code] ? klartext(n.befehl) : 'nichts, diesen Befehl gibt es nicht'}. Der Zähler rückt von ${alt} auf ${n.zaehler}.`,
    };
    n.phase = 'tun';
    return n;
  }
  n.phase = 'holen';
  n.befehle++;
  const w = n.speicher[adresse]!;
  switch (code) {
    case 1:
      n.akku = w;
      n.letzte = {
        von: zelle,
        nach: 'akku',
        wert: w,
        text: `Tun: ${w} aus Zelle ${adresse} kommt in den Akku.`,
      };
      break;
    case 2:
      n.speicher[adresse] = n.akku;
      n.letzte = {
        von: 'akku',
        nach: zelle,
        wert: n.akku,
        text: `Tun: ${n.akku} wird in Zelle ${adresse} abgelegt.`,
      };
      break;
    case 3:
    case 4: {
      const alt = n.akku;
      n.akku = (code === 3 ? alt + w : alt - w + 256) & 255;
      if (code === 3) n.addiert++;
      n.letzte = {
        von: zelle,
        nach: 'rechenwerk',
        wert: w,
        text: `Tun: Das Rechenwerk macht aus ${alt} ${code === 3 ? 'plus' : 'minus'} ${w} die ${n.akku}.`,
      };
      break;
    }
    case 5:
      n.zaehler = adresse;
      n.letzte = {
        von: 'befehl',
        nach: 'zaehler',
        wert: adresse,
        text: `Tun: Der Zähler springt auf ${adresse}.`,
      };
      break;
    case 6:
      if (n.akku === 0) n.zaehler = adresse;
      n.letzte = {
        von: 'akku',
        nach: 'zaehler',
        wert: n.akku,
        text:
          n.akku === 0
            ? `Tun: Der Akku ist null, der Zähler springt auf ${adresse}.`
            : `Tun: Der Akku ist ${n.akku}, also geht es einfach weiter.`,
      };
      break;
    case 7:
      n.aus.push(n.akku);
      n.letzte = {
        von: 'akku',
        nach: 'ausgabe',
        wert: n.akku,
        text: `Tun: ${n.akku} erscheint in der Ausgabe.`,
      };
      break;
    default:
      n.halt = true;
      n.letzte = {
        von: 'befehl',
        nach: 'befehl',
        wert: n.befehl,
        text:
          code === 0
            ? 'Tun: Halt. Das Programm ist fertig.'
            : `Der Wert ${n.befehl} ist kein Befehl. Der Prozessor ist in die Daten gelaufen und bleibt stehen.`,
      };
  }
  return n;
}
/** Lässt ein Programm bis zum Halt laufen, höchstens `max` Befehle */
export function laufe(programm: number[], max = 2000): Maschine {
  let m = starte(programm);
  while (!m.halt && m.befehle < max) m = schritt(m);
  return m;
}

const B = (name: (typeof BEFEHLE)[number]['name'], a = 0): number =>
  kodiere(BEFEHLE.find((b) => b.name === name)!.code, a);
export const PROGRAMME = {
  addieren: {
    name: 'Zwei Zahlen addieren',
    zellen: [B('LADE', 14), B('ADDIERE', 15), B('AUSGABE'), B('HALT'), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3],
  },
  zaehlen: {
    name: 'Hochzählen ohne Ende',
    zellen: [
      B('LADE', 15),
      B('AUSGABE'),
      B('ADDIERE', 14),
      B('SPRINGE', 1),
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
    ],
  },
  malnehmen: {
    name: 'Malnehmen, angefangen',
    zellen: [B('LADE', 15), B('ADDIERE', 14), B('SPEICHERE', 15), 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 6, 7, 0],
  },
} as const;
export type ProgrammId = keyof typeof PROGRAMME;

/** Prüft die Aufgaben am fertigen Lauf */
export const zaehltAb = (m: Maschine): boolean => m.halt && m.aus.join() === '5,4,3,2,1';
export const nimmtMal = (m: Maschine, programm: number[]): boolean =>
  m.halt && m.aus.length === 1 && m.aus[0] === 42 && m.addiert >= 5 && !programm.includes(42);
/** Ein Intel 4004 brauchte acht Takte bei 740 kHz je Befehl */
export const zeit4004 = (befehle: number): number => (befehle * 8) / 740e3;
