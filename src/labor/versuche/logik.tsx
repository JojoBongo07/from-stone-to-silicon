import { useMemo, useState, type KeyboardEvent } from 'react';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { viele } from '../../core/time.ts';
import { Knopf, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, scheibe, schreib, strich, type Male, type Zeiger } from '../flaeche.tsx';
import {
  AUFGABEN,
  GATTER,
  ohne,
  pruefe,
  rechne,
  transistoren,
  type Gatter,
  type GatterArt,
  type Quelle,
  type Schaltung,
  type Zustand,
} from '../modelle/logik.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './logik.module.css';

export const text: VersuchsText = {
  aufgaben: {
    transistor: 'Finde heraus, wann der Ausgang des Gatters aus vier Transistoren null wird.',
    nicht: 'Baue NICHT: Der Ausgang ist immer das Gegenteil des Eingangs.',
    und: 'Baue UND: eins nur, wenn beide Eingänge eins sind.',
    oder: 'Baue ODER: eins, sobald mindestens ein Eingang eins ist.',
    xor: 'Baue Entweder-oder: eins, wenn genau ein Eingang eins ist.',
    addierer: 'Baue eine Schaltung, die zwei Bits addiert.',
    speicher: 'Baue eine Schaltung, die sich merkt, welche Taste zuletzt gedrückt war.',
  },
  erklaerung: [
    'Ein Transistor im Chip ist ein Schalter ohne bewegte Teile. Die eine Sorte leitet, wenn an ihrem Steuereingang eine Eins liegt, die andere bei einer Null. Zusammen verbinden sie den Ausgang immer mit genau einem Pol, deshalb fließt im Ruhezustand fast kein Strom.',
    'Vier davon ergeben ein NAND: null nur dann, wenn beide Eingänge eins sind. Aus NAND allein lässt sich jede andere Verknüpfung bauen, auch ein ganzer Prozessor.',
    'Addieren ist Logik. Eins und eins ergibt im Zweiersystem 10: Summe null, Übertrag eins. Hängt man für jede Stelle eine solche Stufe an, rechnet die Schaltung mit beliebig großen Zahlen.',
    'Führt man den Ausgang zurück zum Eingang, entsteht Gedächtnis. Zwei Gatter halten einander fest, bis ein neuer Impuls kommt. Claude Shannon zeigte 1937 in seiner Abschlussarbeit, dass sich Schaltungen mit der Algebra von George Boole berechnen lassen.',
  ],
  vereinfacht:
    'Alle Gatter schalten hier ohne Verzögerung, offene Eingänge gelten als null. Ein echtes Gatter braucht einige Billionstelsekunden, und die Länge der Leitungen zählt mit.',
  quellen: ['shannon-1938', 'bassett-2002', 'haigh-2021'],
};

const SP = 3,
  ZL = 3;
type Ansicht = 'transistor' | string;
const leer = (n: number): Schaltung => ({ gatter: [], aus: Array.from({ length: n }, () => null) });

interface Mass {
  x: (s: number) => number;
  y: (z: number) => number;
  bw: number;
  bh: number;
  xe: number;
  xa: number;
  ye: (i: number, n: number) => number;
}
function mass(b: number, h: number): Mass {
  const rand = Math.min(70, b * 0.13),
    breit = b - 2 * rand;
  const bw = Math.min(104, breit / SP - 34),
    bh = Math.min(74, h / ZL - 18);
  const hoch = Math.min(h - 24, bh * ZL + 70 * ZL);
  return {
    bw,
    bh,
    xe: rand * 0.52,
    xa: b - rand * 0.52,
    x: (i) => rand + (breit * (i + 0.5)) / SP,
    y: (j) => h / 2 + ((j - (ZL - 1) / 2) * hoch) / ZL,
    ye: (i, n) => h / 2 + (i - (n - 1) / 2) * Math.min(h * 0.44, 190),
  };
}

export default function Logik() {
  const { loese, geloest } = useLabor();
  const farbe = epochenfarbe('rechnen').flint;
  const [ansicht, setAnsicht] = useState<Ansicht>('transistor');
  const [ein, setEin] = useState<Zustand>({ A: 0, B: 0 });
  const [bau, setBau] = useState<Record<string, Schaltung>>({});
  const [gewaehlt, setGewaehlt] = useState<Quelle | null>(null);
  const [art, setArt] = useState<GatterArt>('nand');
  const [halt, setHalt] = useState<Zustand>({});
  const [marke, setMarke] = useState<[number, number]>([0, 1]);
  const [tasten, setTasten] = useState(false);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Schalte A und B um und verfolge, welche Transistoren leiten.',
  });

  const a = AUFGABEN.find((x) => x.id === ansicht);
  const sch = a ? (bau[a.id] ?? leer(a.aus.length)) : null;
  const lauf = useMemo(() => (sch ? rechne(sch, ein, halt) : null), [sch, ein, halt]);
  const probe = useMemo(() => (a && sch ? pruefe(a, sch) : null), [a, sch]);

  const schalte = (q: Quelle, w?: number): void => {
    const neu = { ...ein, [q]: w ?? 1 - (ein[q] ?? 0) };
    klang('schalter');
    if (lauf) setHalt(lauf.zustand);
    setEin(neu);
    if (!a) {
      if (neu.A && neu.B) {
        loese('transistor');
        setBefund({
          text: 'Nur jetzt leiten beide unteren Transistoren, und der Ausgang hängt am Minuspol: null. In allen anderen Fällen zieht ihn mindestens ein oberer zum Pluspol. Das ist ein NAND.',
          art: 'gut',
        });
      } else
        setBefund({
          text: `${neu.A || neu.B ? 'Ein unterer Transistor sperrt noch, also gibt es keinen Weg zum Minuspol.' : 'Beide unteren sperren, beide oberen leiten.'} Der Ausgang ist eins.`,
        });
    }
  };
  const setze = (neu: Schaltung): void => {
    if (!a) return;
    setBau({ ...bau, [a.id]: neu });
    const p = pruefe(a, neu);
    if (p.richtig) {
      if (!geloest.has(a.id)) loese(a.id);
      const t = transistoren(neu);
      setBefund({
        text: `${a.name} stimmt in jeder Zeile der Tabelle. Deine Schaltung braucht ${t} Transistoren.${a.id === 'speicher' ? ' Aus Millionen solcher Zellen besteht der schnelle Speicher eines Prozessors.' : ''}`,
        art: 'gut',
      });
    }
  };
  const verbinde = (id: number, k: number): void => {
    if (!sch || !gewaehlt) return;
    klang('klick');
    setze({
      ...sch,
      gatter: sch.gatter.map((g) =>
        g.id === id ? { ...g, ein: g.ein.map((q, i) => (i === k ? gewaehlt : q)) } : g,
      ),
    });
    setGewaehlt(null);
  };
  const tippePlatz = (i: number, j: number, oben: boolean): void => {
    if (!sch || !a) return;
    const g = sch.gatter.find((x) => x.s === i && x.z === j);
    if (!g) {
      if (gewaehlt) return setGewaehlt(null);
      const id = Math.max(0, ...sch.gatter.map((x) => x.id)) + 1;
      klang('klick');
      const wahl = a.vorrat.includes(art) ? art : 'nand';
      setze({
        ...sch,
        gatter: [
          ...sch.gatter,
          { id, art: wahl, s: i, z: j, ein: Array.from({ length: GATTER[wahl].ein }, () => null) },
        ],
      });
      setBefund({
        text: 'Tippe eine Quelle an, einen Eingang links oder ein Gatter, danach das Ziel. Die obere Hälfte eines Gatters ist sein erster Eingang.',
      });
      return;
    }
    if (gewaehlt) return verbinde(g.id, GATTER[g.art].ein === 1 || oben ? 0 : 1);
    setGewaehlt(`g${g.id}`);
  };
  const tippeAus = (i: number): void => {
    if (!sch || !gewaehlt) return;
    klang('klick');
    setze({ ...sch, aus: sch.aus.map((q, k) => (k === i ? gewaehlt : q)) });
    setGewaehlt(null);
  };
  const zeiger = (p: Zeiger, b: number, h: number): void => {
    if (p.art !== 'ab') return;
    setTasten(false);
    const m = mass(b, h);
    if (!a) {
      schalte(p.x < b / 2 ? 'A' : 'B');
      return;
    }
    const n = a.ein.length;
    for (let i = 0; i < n; i++)
      if (Math.abs(p.x - m.xe) < 40 && Math.abs(p.y - m.ye(i, n)) < 34) {
        const q = a.ein[i]!.q;
        // Kurz auf das Feld: Quelle wählen; ein zweites Mal schaltet um
        if (gewaehlt === q) {
          setGewaehlt(null);
          schalte(q);
        } else setGewaehlt(q);
        return;
      }
    for (let i = 0; i < a.aus.length; i++)
      if (Math.abs(p.x - m.xa) < 40 && Math.abs(p.y - m.ye(i, a.aus.length)) < 34) return tippeAus(i);
    for (let i = 0; i < SP; i++)
      for (let j = 0; j < ZL; j++)
        if (Math.abs(p.x - m.x(i)) < m.bw / 2 + 12 && Math.abs(p.y - m.y(j)) < m.bh / 2 + 8)
          return tippePlatz(i, j, p.y < m.y(j));
    setGewaehlt(null);
  };
  const taste = (e: KeyboardEvent): void => {
    if (!a || !sch) return;
    const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (r) {
      e.preventDefault();
      setTasten(true);
      return setMarke([
        Math.max(0, Math.min(SP - 1, marke[0] + r[0]!)),
        Math.max(0, Math.min(ZL - 1, marke[1] + r[1]!)),
      ]);
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setTasten(true);
      tippePlatz(marke[0], marke[1], !e.shiftKey);
    }
    const g = sch.gatter.find((x) => x.s === marke[0] && x.z === marke[1]);
    if ((e.key === 'Delete' || e.key === 'Backspace') && g) setze(ohne(sch, g.id));
    if (e.key === 'Escape') setGewaehlt(null);
  };

  const an = farbe,
    aus = TISCH.hell;
  const maleTransistoren: Male = (c, b, h) => {
    const k = Math.min(h / 440, b / 560),
      X = b / 2,
      Y = h / 2 + 14 * k;
    const A = ein.A ?? 0,
      B = ein.B ?? 0,
      q = A && B ? 0 : 1;
    const L = (p: [number, number][], ist: boolean, d = 4): void =>
      strich(
        c,
        p.map(([x, y]) => [X + x * k, Y + y * k]),
        ist ? an : aus,
        d * k,
      );
    const T = (x: number, y: number, sorte: 'p' | 'n', w: number, name: string, links: boolean): void => {
      const zu = sorte === 'n' ? w === 1 : w === 0,
        d = links ? -1 : 1;
      // Schalter: Hebel zwischen zwei Kontakten
      L(
        [
          [x, y - 46],
          [x, y - 24],
        ],
        zu ? sorte === 'p' || q === 0 : sorte === 'p',
      );
      L(
        [
          [x, y + 24],
          [x, y + 46],
        ],
        zu,
      );
      scheibe(c, X + x * k, Y + (y - 22) * k, 6 * k, TISCH.kreide);
      scheibe(c, X + x * k, Y + (y + 22) * k, 6 * k, TISCH.kreide);
      strich(
        c,
        zu
          ? [
              [X + x * k, Y + (y + 22) * k],
              [X + x * k, Y + (y - 22) * k],
            ]
          : [
              [X + x * k, Y + (y + 22) * k],
              [X + (x - d * 26) * k, Y + (y - 16) * k],
            ],
        zu ? an : TISCH.leise,
        7 * k,
      );
      const gx = x + d * 58;
      L(
        [
          [x + d * 26, y],
          [gx, y],
        ],
        !!w,
        3,
      );
      if (sorte === 'p') scheibe(c, X + (x + d * 20) * k, Y + y * k, 5 * k, TISCH.grund, w ? an : aus, 2);
      scheibe(c, X + (gx + d * 15) * k, Y + y * k, 16 * k, w ? an : TISCH.feld, w ? an : aus, 2);
      schreib(c, name, X + (gx + d * 15) * k, Y + y * k, {
        g: 15 * k,
        fett: 640,
        mitte: true,
        basis: 'middle',
        farbe: w ? TISCH.grund : TISCH.kreide,
      });
    };
    L(
      [
        [-150, -178],
        [150, -178],
      ],
      true,
      6,
    );
    L(
      [
        [-70, -178],
        [-70, -146],
      ],
      true,
    );
    L(
      [
        [70, -178],
        [70, -146],
      ],
      true,
    );
    L(
      [
        [-70, -54],
        [-70, -40],
        [70, -40],
        [70, -54],
      ],
      q === 1,
    );
    L(
      [
        [0, -40],
        [0, -16],
      ],
      q === 1,
    );
    L(
      [
        [0, -28],
        [210, -28],
      ],
      q === 1,
      5,
    );
    L(
      [
        [-60, 172],
        [60, 172],
      ],
      q === 0,
      6,
    );
    T(-70, -100, 'p', A, 'A', true);
    T(70, -100, 'p', B, 'B', false);
    T(0, 30, 'n', A, 'A', true);
    T(0, 122, 'n', B, 'B', false);
    schreib(c, 'Plus', X - 150 * k, Y - 194 * k, { g: 15 * k, farbe: TISCH.leise });
    schreib(c, 'Minus', X + 74 * k, Y + 172 * k, { g: 15 * k, farbe: TISCH.leise, basis: 'middle' });
    scheibe(c, X + 226 * k, Y - 28 * k, 22 * k, q ? an : TISCH.feld, q ? an : aus, 2);
    schreib(c, String(q), X + 226 * k, Y - 27 * k, {
      g: 22 * k,
      fett: 700,
      mitte: true,
      basis: 'middle',
      farbe: q ? TISCH.grund : TISCH.kreide,
    });
    schreib(c, 'Ausgang', X + 226 * k, Y + 14 * k, { g: 14 * k, mitte: true, farbe: TISCH.leise });
  };
  const maleGatter: Male = (c, b, h) => {
    if (!a || !sch || !lauf) return;
    const m = mass(b, h),
      n = a.ein.length;
    const quelle = (q: Quelle): [number, number] => {
      const i = a.ein.findIndex((e) => e.q === q);
      if (i >= 0) return [m.xe + 24, m.ye(i, n)];
      const g = sch.gatter.find((x) => `g${x.id}` === q);
      return g ? [m.x(g.s) + m.bw / 2 + 5, m.y(g.z)] : [0, 0];
    };
    const pin = (g: Gatter, k: number): [number, number] => [
      m.x(g.s) - m.bw / 2,
      m.y(g.z) + (GATTER[g.art].ein === 1 ? 0 : (k - 0.5) * m.bh * 0.52),
    ];
    const draht = (q: Quelle, [x2, y2]: [number, number]): void => {
      const [x1, y1] = quelle(q),
        w = lauf.zustand[q] ?? 0;
      c.beginPath();
      c.moveTo(x1, y1);
      if (x2 > x1 + 8) {
        const mx = Math.max(20, (x2 - x1) * 0.5);
        c.bezierCurveTo(x1 + mx, y1, x2 - mx, y2, x2, y2);
      } else {
        // Rückführung: außen herum
        const um = y1 < y2 ? 1 : -1,
          yb = (y1 + y2) / 2 + (Math.abs(y1 - y2) < 20 ? um * m.bh : 0);
        c.bezierCurveTo(x1 + 42, y1, x1 + 42, yb, (x1 + x2) / 2, yb);
        c.bezierCurveTo(x2 - 42, yb, x2 - 42, y2, x2, y2);
      }
      c.strokeStyle = w ? an : aus;
      c.lineWidth = w ? 4 : 3;
      c.stroke();
    };
    for (let i = 0; i < SP; i++)
      for (let j = 0; j < ZL; j++) {
        if (sch.gatter.some((g) => g.s === i && g.z === j)) continue;
        c.fillStyle = TISCH.schatten;
        c.beginPath();
        c.roundRect(m.x(i) - m.bw / 2, m.y(j) - m.bh / 2, m.bw, m.bh, 4);
        c.fill();
        strich(
          c,
          [
            [m.x(i) - 6, m.y(j)],
            [m.x(i) + 6, m.y(j)],
          ],
          TISCH.hell,
          2,
        );
        strich(
          c,
          [
            [m.x(i), m.y(j) - 6],
            [m.x(i), m.y(j) + 6],
          ],
          TISCH.hell,
          2,
        );
      }
    for (const g of sch.gatter) g.ein.forEach((q, k) => q && draht(q, pin(g, k)));
    sch.aus.forEach((q, i) => q && draht(q, [m.xa - 24, m.ye(i, a.aus.length)]));
    for (const g of sch.gatter) {
      const x = m.x(g.s),
        y = m.y(g.z),
        w = lauf.zustand[`g${g.id}`] ?? 0,
        sel = gewaehlt === `g${g.id}`;
      c.fillStyle = sel ? TISCH.kreide : TISCH.feld2;
      c.beginPath();
      c.roundRect(x - m.bw / 2, y - m.bh / 2, m.bw, m.bh, 4);
      c.fill();
      schreib(c, GATTER[g.art].name, x, y + 1, {
        g: Math.min(17, m.bw * 0.2),
        fett: 640,
        mitte: true,
        basis: 'middle',
        farbe: sel ? TISCH.grund : TISCH.kreide,
      });
      scheibe(c, x + m.bw / 2 + 3, y, 7, w ? an : TISCH.feld, w ? an : aus, 2);
      g.ein.forEach((q, k) => {
        const [px, py] = pin(g, k);
        scheibe(
          c,
          px,
          py,
          6,
          q ? (lauf.zustand[q] ? an : TISCH.feld) : TISCH.grund,
          q && lauf.zustand[q] ? an : TISCH.leise,
          2,
        );
      });
    }
    if (tasten) {
      c.strokeStyle = TISCH.weiss;
      c.lineWidth = 2;
      c.strokeRect(m.x(marke[0]) - m.bw / 2 - 5, m.y(marke[1]) - m.bh / 2 - 5, m.bw + 10, m.bh + 10);
    }
    const feld = (x: number, y: number, w: number, name: string, sel: boolean): void => {
      scheibe(c, x, y, 22, w ? an : TISCH.feld, sel ? TISCH.weiss : w ? an : aus, sel ? 4 : 2);
      schreib(c, String(w), x, y + 1, {
        g: 19,
        fett: 700,
        mitte: true,
        basis: 'middle',
        farbe: w ? TISCH.grund : TISCH.kreide,
      });
      schreib(
        c,
        name,
        Math.max(4 + c.measureText(name).width * 0.34, Math.min(b - 4 - c.measureText(name).width * 0.34, x)),
        y + 42,
        { g: 13, mitte: true, farbe: TISCH.leise },
      );
    };
    a.ein.forEach((e, i) => feld(m.xe, m.ye(i, n), ein[e.q] ?? 0, e.name, gewaehlt === e.q));
    a.aus.forEach((name, i) => feld(m.xa, m.ye(i, a.aus.length), lauf.aus[i] ?? 0, name, false));
  };

  const quellen =
    a && sch
      ? [
          ...a.ein.map((e) => ({ q: e.q, name: e.name })),
          ...sch.gatter.map((g) => ({ q: `g${g.id}`, name: `${GATTER[g.art].name} ${g.id}` })),
        ]
      : [];
  const g = sch?.gatter.find((x) => `g${x.id}` === gewaehlt);
  return (
    <>
      <Tisch>
        <Flaeche
          label={
            a
              ? `Schaltbrett mit ${viele(sch!.gatter.length, 'einem Gatter', 'Gattern')}. Ausgang ${lauf!.aus.join(' ')}. Die Verdrahtung steht auch als Liste in der Tafel.`
              : `Vier Transistoren. A ist ${ein.A}, B ist ${ein.B}, der Ausgang ${ein.A && ein.B ? 0 : 1}.`
          }
          male={a ? maleGatter : maleTransistoren}
          onZeiger={zeiger}
          cursor="pointer"
          tabIndex={a ? 0 : undefined}
          onKeyDown={taste}
        />
      </Tisch>
      <Griffe>
        {(a?.ein ?? AUFGABEN[1]!.ein).map((e) => (
          <Knopf
            key={e.q}
            art={ein[e.q] ? 'haupt' : 'neben'}
            aria-pressed={!!ein[e.q]}
            onClick={() => schalte(e.q)}
          >
            {e.name}: {ein[e.q] ?? 0}
          </Knopf>
        ))}
        {a && a.vorrat.length > 1 && (
          <Segmente
            label="Neues Gatter"
            wert={a.vorrat.includes(art) ? art : 'nand'}
            optionen={a.vorrat.map((v) => ({ wert: v, name: GATTER[v].name }))}
            onWahl={setArt}
          />
        )}
        {g && (
          <Knopf
            klein
            onClick={() => {
              setze(ohne(sch!, g.id));
              setGewaehlt(null);
            }}
          >
            {GATTER[g.art].name} entfernen
          </Knopf>
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Was möchtest du bauen?"
          wert={ansicht}
          optionen={[
            { wert: 'transistor', name: 'Vier Transistoren' },
            ...AUFGABEN.map((x) => ({ wert: x.id, name: x.name })),
          ]}
          onWahl={(v) => {
            setAnsicht(v);
            setGewaehlt(null);
            setHalt({});
            setEin({ A: 0, B: 0 });
            const n = AUFGABEN.find((x) => x.id === v);
            setBefund({
              text: n
                ? 'Tippe auf ein leeres Feld, um ein Gatter zu setzen.'
                : 'Schalte A und B um und verfolge, welche Transistoren leiten.',
            });
          }}
        />
        <Befund art={befund.art ?? null}>
          {lauf?.schwingt
            ? 'Diese Schaltung kommt nicht zur Ruhe, sie kippt ständig hin und her.'
            : befund.text}
        </Befund>
        {a && sch && probe && (
          <>
            <table className={s.tafel}>
              <caption>{a.folge ? 'Diese Impulse nacheinander' : 'So soll es sein'}</caption>
              <thead>
                <tr>
                  {a.ein.map((e) => (
                    <th key={e.q}>{e.name}</th>
                  ))}
                  {a.aus.map((q) => (
                    <th key={q}>{q}</th>
                  ))}
                  <th>Bei dir</th>
                </tr>
              </thead>
              <tbody>
                {a.proben.map((p, i) => {
                  const da = sch.aus.every((q) => q !== null),
                    ok = da && probe.ergebnisse[i]!.every((v, k) => v === p.aus[k]);
                  return (
                    <tr
                      key={i}
                      data-ok={ok || undefined}
                      data-jetzt={
                        (!a.folge && a.ein.every((e, k) => (ein[e.q] ?? 0) === p.ein[k])) || undefined
                      }
                    >
                      {p.ein.map((v, k) => (
                        <td key={k}>{v}</td>
                      ))}
                      {p.aus.map((v, k) => (
                        <td key={k}>{v}</td>
                      ))}
                      <td>
                        {da ? `${probe.ergebnisse[i]!.join(' ')} ${ok ? 'stimmt' : 'falsch'}` : 'offen'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Messwerte>
              <Messwert name="Gatter" wert={sch.gatter.length} />
              <Messwert name="Transistoren" wert={transistoren(sch)} />
            </Messwerte>
            <Gruppe titel="Verdrahtung">
              {!sch.gatter.length && <p className="lese">Noch kein Gatter auf dem Brett.</p>}
              <ul className={s.liste}>
                {sch.gatter.map((x) => (
                  <li key={x.id}>
                    <strong>
                      {GATTER[x.art].name} {x.id}
                    </strong>
                    {x.ein.map((q, k) => (
                      <label key={k}>
                        {x.ein.length === 1 ? 'Eingang' : k ? 'unten' : 'oben'}
                        <select
                          value={q ?? ''}
                          onChange={(e) =>
                            setze({
                              ...sch,
                              gatter: sch.gatter.map((y) =>
                                y.id === x.id
                                  ? { ...y, ein: y.ein.map((w, i) => (i === k ? e.target.value || null : w)) }
                                  : y,
                              ),
                            })
                          }
                        >
                          <option value="">offen</option>
                          {quellen.map((o) => (
                            <option key={o.q} value={o.q}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </li>
                ))}
                {a.aus.map((name, k) => (
                  <li key={name}>
                    <strong>{name === 'Q' ? 'Ausgang' : name}</strong>
                    <label>
                      von
                      <select
                        value={sch.aus[k] ?? ''}
                        onChange={(e) =>
                          setze({
                            ...sch,
                            aus: sch.aus.map((w, i) => (i === k ? e.target.value || null : w)),
                          })
                        }
                      >
                        <option value="">offen</option>
                        {quellen.map((o) => (
                          <option key={o.q} value={o.q}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </li>
                ))}
              </ul>
            </Gruppe>
          </>
        )}
      </Steuerung>
    </>
  );
}
