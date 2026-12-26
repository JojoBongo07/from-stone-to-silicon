/**
 * Chipfertigung im Querschnitt. Jede Spalte trägt einen Stapel von Schichten auf Silizium.
 * Längen zählen in Gatelängen: Ein Muster hat immer dieselbe Form, nur die Unschärfe des Lichts
 * wächst, je kleiner man baut.
 */
export const N = 300;
export const BREITE = 10;
export type Stoff = 'oxid' | 'poly' | 'metall';
export type Maske = 'gate' | 'kontakte' | 'leitungen';
export type Schritt =
  | 'oxidieren'
  | 'poly'
  | 'isolieren'
  | 'metall'
  | 'lack'
  | 'belichten'
  | 'entwickeln'
  | 'aetzen'
  | 'abloesen'
  | 'dotieren';
export interface Scheibe {
  stapel: [Stoff, number][][];
  /** 1 = Lack vorhanden */
  lack: number[];
  /** aufgenommenes Licht, 1 = volle Belichtung */
  dosis: number[];
  dotiert: number[];
}
export const LICHT = [
  { id: 'g', name: 'Quecksilberlampe', nm: 436, na: 0.4, jahr: 1980 },
  { id: 'duv', name: 'Excimerlaser', nm: 248, na: 0.6, jahr: 1995 },
  { id: 'immersion', name: 'Laser unter Wasser', nm: 193, na: 1.35, jahr: 2007 },
  { id: 'euv', name: 'Extremes Ultraviolett', nm: 13.5, na: 0.33, jahr: 2019 },
] as const;
export type LichtId = (typeof LICHT)[number]['id'];
export const GROESSEN = [1000, 250, 60, 20] as const;

export const x = (i: number): number => ((i + 0.5) / N - 0.5) * BREITE;
export const neueScheibe = (): Scheibe => ({
  stapel: Array.from({ length: N }, () => []),
  lack: Array(N).fill(0),
  dosis: Array(N).fill(0),
  dotiert: Array(N).fill(0),
});
/** Durchlässigkeit der Masken */
export const OEFFNUNG: Record<Maske, (x: number) => boolean> = {
  gate: (p) => Math.abs(p) > 0.5,
  kontakte: (p) => Math.abs(Math.abs(p) - 2.5) < 0.5,
  leitungen: (p) => !(Math.abs(p) > 1.5 && Math.abs(p) < 4.2),
};
/** Unschärfe des Bildes in Gatelängen */
export const unschaerfe = (licht: LichtId, nm: number): number => {
  const l = LICHT.find((q) => q.id === licht)!;
  return (0.22 * l.nm) / l.na / nm;
};
/** Kleinste einzelne Linie, die der Lack noch wiedergibt, in Nanometern */
export const grenze = (licht: LichtId): number => 1.349 * unschaerfe(licht, 1);
const erf = (z: number): number => {
  const t = 1 / (1 + 0.3275911 * Math.abs(z));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-z * z);
  return z < 0 ? -y : y;
};
/** Licht auf dem Lack: Maske, verwischt durch die Beugung */
export function bild(maske: Maske, licht: LichtId, nm: number): number[] {
  const s = Math.max(0.02, unschaerfe(licht, nm)) * Math.SQRT2;
  const kanten: Record<Maske, [number, number][]> = {
    gate: [
      [-99, -0.5],
      [0.5, 99],
    ],
    kontakte: [
      [-3, -2],
      [2, 3],
    ],
    leitungen: [
      [-99, -4.2],
      [-1.5, 1.5],
      [4.2, 99],
    ],
  };
  return Array.from({ length: N }, (_, i) =>
    kanten[maske].reduce((sum, [a, b]) => sum + (erf((b - x(i)) / s) - erf((a - x(i)) / s)) / 2, 0),
  );
}

const DICKE: Record<string, number> = { oxidieren: 0.12, poly: 0.55, isolieren: 0.6, metall: 0.42 };
export interface Folge {
  s: Scheibe;
  ok: boolean;
  text: string;
}
const kopie = (s: Scheibe): Scheibe => ({
  stapel: s.stapel.map((q) => q.map(([m, d]): [Stoff, number] => [m, d])),
  lack: [...s.lack],
  dosis: [...s.dosis],
  dotiert: [...s.dotiert],
});

/** Führt einen Prozessschritt aus; unmögliche Schritte lassen die Scheibe unverändert */
export function fuehreAus(
  s: Scheibe,
  schritt: Schritt,
  wahl: { maske: Maske; licht: LichtId; nm: number },
): Folge {
  const hatLack = s.lack.some((l) => l > 0);
  const nein = (text: string): Folge => ({ s, ok: false, text });
  const n = kopie(s);
  const lege = (m: Stoff, d: number): void => {
    for (const q of n.stapel) {
      const o = q.at(-1);
      if (o?.[0] === m) o[1] += d;
      else q.push([m, d]);
    }
  };
  switch (schritt) {
    case 'oxidieren':
      if (hatLack) return nein('Der Ofen ist 1000 Grad heiß. Der Lack würde verbrennen.');
      if (!s.stapel.some((q) => !q.length))
        return nein('Nirgends liegt blankes Silizium. Hier wächst kein Oxid mehr.');
      for (const q of n.stapel) if (!q.length) q.push(['oxid', DICKE.oxidieren!]);
      return {
        s: n,
        ok: true,
        text: 'In der Hitze verbindet sich die Oberfläche mit Sauerstoff. Eine dünne Glasschicht wächst.',
      };
    case 'poly':
    case 'isolieren':
    case 'metall':
      if (hatLack) return nein('Erst den Lack ablösen, sonst liegt er unter der neuen Schicht begraben.');
      lege(schritt === 'poly' ? 'poly' : schritt === 'metall' ? 'metall' : 'oxid', DICKE[schritt]!);
      return {
        s: n,
        ok: true,
        text: {
          poly: 'Aus Gas lagert sich leitendes Silizium auf der ganzen Scheibe ab.',
          isolieren: 'Eine dicke Glasschicht deckt alles zu und isoliert.',
          metall: 'Metall legt sich über alles und füllt die offenen Löcher.',
        }[schritt],
      };
    case 'lack':
      if (hatLack) return nein('Es ist schon Lack auf der Scheibe.');
      n.lack.fill(1);
      n.dosis.fill(0);
      return { s: n, ok: true, text: 'Ein Tropfen Lack verteilt sich auf der schnell drehenden Scheibe.' };
    case 'belichten': {
      if (!hatLack) return nein('Ohne Lack hinterlässt das Licht keine Spur.');
      const b = bild(wahl.maske, wahl.licht, wahl.nm);
      n.dosis = n.dosis.map((d, i) => Math.min(1.2, d + b[i]!));
      return {
        s: n,
        ok: true,
        text: 'Licht fällt durch die Maske und verändert den Lack. Zu sehen ist das erst nach dem Entwickeln.',
      };
    }
    case 'entwickeln': {
      if (!hatLack) return nein('Es gibt keinen Lack zu entwickeln.');
      if (!s.dosis.some((d, i) => d > 0.5 && s.lack[i]))
        return nein('Der Lack ist noch unbelichtet. Der Entwickler ändert nichts.');
      n.lack = n.lack.map((l, i) => (n.dosis[i]! > 0.5 ? 0 : l));
      const bleibt = n.lack.some((l) => l > 0);
      return {
        s: n,
        ok: true,
        text: bleibt
          ? 'Der belichtete Lack ist weggespült, der Rest schützt, was darunter liegt.'
          : 'Alles weg. Das Licht war zu grob, die feine Linie ist im Unscharfen verschwunden.',
      };
    }
    case 'aetzen': {
      const zaehl = { oxid: 0, poly: 0, metall: 0 };
      n.stapel.forEach((q, i) => !n.lack[i] && q.length && zaehl[q.at(-1)![0]]++);
      const m = (Object.keys(zaehl) as Stoff[]).sort((a, b) => zaehl[b] - zaehl[a])[0]!;
      if (!zaehl[m])
        return nein('Hier ist nichts zu ätzen. Freies Silizium greift dieses Verfahren nicht an.');
      n.stapel.forEach((q, i) => !n.lack[i] && q.at(-1)?.[0] === m && q.pop());
      return {
        s: n,
        ok: true,
        text: hatLack
          ? `Das Plasma frisst ${{ oxid: 'das Glas', poly: 'das leitende Silizium', metall: 'das Metall' }[m]} weg, überall, wo kein Lack schützt.`
          : `Ohne Lack schützt nichts. ${{ oxid: 'Das Glas', poly: 'Das leitende Silizium', metall: 'Das Metall' }[m]} ist überall weg.`,
      };
    }
    case 'abloesen':
      if (!hatLack) return nein('Es ist kein Lack auf der Scheibe.');
      n.lack.fill(0);
      n.dosis.fill(0);
      return { s: n, ok: true, text: 'Der Lack hat seinen Dienst getan und wird abgelöst.' };
    case 'dotieren': {
      let z = 0;
      n.stapel.forEach((q, i) => {
        const frei = !n.lack[i] && q.every(([m, d]) => m === 'oxid' && d < 0.2);
        if (frei) {
          n.dotiert[i] = 1;
          z++;
        }
      });
      if (!z)
        return nein('Die Ionen bleiben überall in den Schichten stecken. Das Silizium erreicht keines.');
      return {
        s: n,
        ok: true,
        text: 'Phosphor-Ionen schießen durch das dünne Glas ins Silizium. Was dicker bedeckt ist, bleibt verschont.',
      };
    }
  }
}

const abschnitte = (a: boolean[]): [number, number][] => {
  const r: [number, number][] = [];
  a.forEach((w, i) => (w ? (r.length && r.at(-1)![1] === i - 1 ? (r.at(-1)![1] = i) : r.push([i, i])) : 0));
  return r;
};
export interface Befundung {
  gate: boolean;
  kanal: boolean;
  anschluss: boolean;
  /** Länge des Gates in Gatelängen */
  laenge: number;
  text: string;
}
/** Prüft, wie weit der Transistor ist */
export function pruefe(s: Scheibe): Befundung {
  const poly = abschnitte(s.stapel.map((q) => q.some(([m]) => m === 'poly')));
  const g = poly.find(([a, b]) => x(a) < 0 && x(b) > 0);
  const laenge = g ? ((g[1] - g[0] + 1) / N) * BREITE : 0;
  const auf = g ? s.stapel[Math.floor((g[0] + g[1]) / 2)]![0]?.[0] === 'oxid' : false;
  const gate = poly.length === 1 && !!g && laenge > 0.5 && laenge < 1.6 && auf;
  const aus = { gate, kanal: false, anschluss: false, laenge };
  if (!g || !poly.length) return { ...aus, text: 'Noch kein Gate auf der Scheibe.' };
  if (!auf)
    return {
      ...aus,
      text: 'Das Gate liegt direkt auf dem Silizium. Dazwischen fehlt die Glasschicht, es entsteht ein Kurzschluss.',
    };
  if (!gate)
    return {
      ...aus,
      text:
        laenge >= 1.6
          ? 'Die leitende Schicht bedeckt noch die ganze Scheibe. Ein Gate ist eine schmale Linie.'
          : 'Das Gate ist zu schmal geworden.',
    };
  const d = s.dotiert,
    drunter = d.slice(g[0] + 3, g[1] - 2).some((v) => v > 0);
  const links = d.slice(Math.max(0, g[0] - 6), g[0]).some((v) => v > 0),
    rechts = d.slice(g[1] + 1, g[1] + 7).some((v) => v > 0);
  const kanal = links && rechts && !drunter;
  if (drunter)
    return {
      ...aus,
      text: 'Auch unter dem Gate ist dotiert. Der Strom fließt immer, der Schalter lässt sich nicht ausschalten.',
    };
  if (!kanal)
    return { ...aus, text: 'Das Gate steht. Links und rechts davon fehlen noch die dotierten Zonen.' };
  const metall = abschnitte(s.stapel.map((q) => q.some(([m]) => m === 'metall')));
  const seite = (i: number): 'l' | 'r' | 'g' | null => {
    const q = s.stapel[i]!,
      k = q.findIndex(([m]) => m === 'metall');
    if (k < 0) return null;
    if (k === 0) return d[i] ? (i < g[0] ? 'l' : 'r') : null;
    return q[k - 1]![0] === 'poly' ? 'g' : null;
  };
  let l = false,
    r = false;
  for (const [a, b] of metall) {
    const t = new Set(Array.from({ length: b - a + 1 }, (_, i) => seite(a + i)).filter(Boolean));
    if (t.size > 1)
      return {
        ...aus,
        kanal,
        text: 'Kurzschluss: Ein Stück Metall verbindet Anschlüsse, die getrennt sein müssen.',
      };
    if (t.has('l')) l = true;
    if (t.has('r')) r = true;
  }
  const anschluss = l && r;
  return {
    ...aus,
    kanal,
    anschluss,
    text: anschluss
      ? 'Der Transistor ist fertig. Lege Spannung ans Gate und sieh zu.'
      : metall.length
        ? 'Das Metall berührt noch nicht beide dotierten Zonen.'
        : 'Source und Drain sind fertig. Jetzt fehlen Isolierung, Kontaktlöcher und Metall.',
  };
}

/** Bewährte Reihenfolge, zugleich Hilfe im Experiment */
export const REZEPT: { schritt: Schritt; maske?: Maske; zu: 'gate' | 'kanal' | 'anschluss' }[] = [
  { schritt: 'oxidieren', zu: 'gate' },
  { schritt: 'poly', zu: 'gate' },
  { schritt: 'lack', zu: 'gate' },
  { schritt: 'belichten', maske: 'gate', zu: 'gate' },
  { schritt: 'entwickeln', zu: 'gate' },
  { schritt: 'aetzen', zu: 'gate' },
  { schritt: 'abloesen', zu: 'gate' },
  { schritt: 'dotieren', zu: 'kanal' },
  { schritt: 'isolieren', zu: 'anschluss' },
  { schritt: 'lack', zu: 'anschluss' },
  { schritt: 'belichten', maske: 'kontakte', zu: 'anschluss' },
  { schritt: 'entwickeln', zu: 'anschluss' },
  { schritt: 'aetzen', zu: 'anschluss' },
  { schritt: 'abloesen', zu: 'anschluss' },
  { schritt: 'metall', zu: 'anschluss' },
  { schritt: 'lack', zu: 'anschluss' },
  { schritt: 'belichten', maske: 'leitungen', zu: 'anschluss' },
  { schritt: 'entwickeln', zu: 'anschluss' },
  { schritt: 'aetzen', zu: 'anschluss' },
  { schritt: 'abloesen', zu: 'anschluss' },
];
