import { useEffect, useMemo, useRef, useState } from 'react';
import { epochenfarbe } from '../../content/data.ts';
import { klang, type Klang } from '../../core/klang.ts';
import { viele, zahl } from '../../core/time.ts';
import { sanft } from '../../three/buehne.ts';
import { Knopf, Schalter, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, scheibe, schreib, strich, type Male } from '../flaeche.tsx';
import {
  BREITE,
  GROESSEN,
  LICHT,
  N,
  OEFFNUNG,
  REZEPT,
  fuehreAus,
  grenze,
  neueScheibe,
  pruefe,
  x,
  type LichtId,
  type Maske,
  type Scheibe,
  type Schritt,
  type Stoff,
} from '../modelle/lithografie.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './lithografie.module.css';

export const text: VersuchsText = {
  aufgaben: {
    gate: 'Forme aus der Leitschicht ein schmales Gate auf dünnem Glas.',
    schalter: 'Baue den Transistor fertig und schalte ihn ein und aus.',
    fein: 'Drucke ein Gate von 20 Nanometern.',
  },
  erklaerung: [
    'Ein Chip wird nicht zusammengesetzt, sondern gedruckt. Immer derselbe Kreislauf: Schicht auftragen, Lack darüber, durch eine Maske belichten, entwickeln, ätzen, Lack ablösen. Jede Runde fügt ein Muster hinzu, bei allen Milliarden Transistoren einer Scheibe zugleich.',
    'Das Glas, das auf Silizium in der Hitze von selbst wächst, macht es so nützlich. Es isoliert, schützt und dient als Schablone. Beim Dotieren schirmt das Gate den Kanal unter sich ab, deshalb liegen Source und Drain immer genau an seinen Kanten.',
    'Wie fein sich drucken lässt, bestimmt das Licht. An den Rändern der Maske wird es gebeugt und verschwimmt. Kürzere Wellen verschwimmen weniger. Darum wanderte die Industrie in fünfzig Jahren vom sichtbaren Licht ins extreme Ultraviolett, das nur noch Spiegel lenken können.',
    'Der fertige Schalter braucht nur ein elektrisches Feld. Spannung am Gate zieht Elektronen unter das Glas, und Source und Drain sind verbunden.',
  ],
  vereinfacht:
    'Der Querschnitt zeigt einen einzelnen n-Kanal-Transistor in der Bauweise der 1970er Jahre, nicht maßstäblich in der Höhe. Moderne Transistoren stehen als Lamellen auf der Scheibe, ihr Gate liegt auf drei oder vier Seiten an. Die Auflösung folgt einer vereinfachten Beugungsrechnung ohne die Tricks der Industrie wie Mehrfachbelichtung.',
  quellen: ['bassett-2002', 'lecuyer-2006', 'dennard-1974', 'bakshi-2018', 'chm-lithografie'],
};

const ANLAGEN: { id: Schritt; name: string; klang: Klang }[] = [
  { id: 'oxidieren', name: 'Oxidieren', klang: 'zisch' },
  { id: 'poly', name: 'Leitschicht', klang: 'zisch' },
  { id: 'isolieren', name: 'Glasschicht', klang: 'zisch' },
  { id: 'metall', name: 'Metall', klang: 'zisch' },
  { id: 'lack', name: 'Lack', klang: 'tropfen' },
  { id: 'belichten', name: 'Belichten', klang: 'schalter' },
  { id: 'entwickeln', name: 'Entwickeln', klang: 'tropfen' },
  { id: 'aetzen', name: 'Ätzen', klang: 'zisch' },
  { id: 'abloesen', name: 'Lack ablösen', klang: 'tropfen' },
  { id: 'dotieren', name: 'Dotieren', klang: 'klick' },
];
const NAME = Object.fromEntries(ANLAGEN.map((a) => [a.id, a.name])) as Record<Schritt, string>;
const MASKEN: Record<Maske, string> = { gate: 'Gate', kontakte: 'Kontaktlöcher', leitungen: 'Leitungen' };
const VERGLEICH: Record<number, string> = {
  1000: 'Achtzigmal feiner als ein Haar',
  250: 'So schmal wie zwei Viren',
  60: 'Halb so breit wie ein Virus',
  20: 'Rund 85 Siliziumatome nebeneinander',
};
const FARBE: Record<Stoff, string> = { oxid: '#5f7b82', poly: '#a9b4b1', metall: '#e4e8e5' };

interface Bild {
  alt: Scheibe;
  neu: Scheibe;
  t: number;
  schritt: Schritt | null;
}

export default function Lithografie() {
  const { loese } = useLabor();
  const [verlauf, setVerlauf] = useState<{ s: Scheibe; schritt: Schritt | null; maske: Maske }[]>(() => [
    { s: neueScheibe(), schritt: null, maske: 'gate' },
  ]);
  const [maske, setMaske] = useState<Maske>('gate');
  const [licht, setLicht] = useState<LichtId>('g');
  const [nm, setNm] = useState<number>(1000);
  const [an, setAn] = useState(false);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Vor dir liegt eine blanke Scheibe Silizium, von der Seite gesehen. Beginne mit einer dünnen Glasschicht: Oxidieren.',
  });
  const jetzt = verlauf.at(-1)!,
    lage = useMemo(() => pruefe(jetzt.s), [jetzt.s]);
  const bild = useRef<Bild>({ alt: jetzt.s, neu: jetzt.s, t: 1, schritt: null });
  const [rege, setRege] = useState(false);
  const gebeugt = useRef({ maske });
  gebeugt.current.maske = maske;

  const tue = (schritt: Schritt): void => {
    const f = fuehreAus(jetzt.s, schritt, { maske, licht, nm });
    if (!f.ok) {
      klang('dumpf');
      return setBefund({ text: f.text, art: 'schlecht' });
    }
    klang(ANLAGEN.find((a) => a.id === schritt)!.klang);
    bild.current = { alt: jetzt.s, neu: f.s, t: 0, schritt };
    setRege(true);
    setAn(false);
    setVerlauf([...verlauf, { s: f.s, schritt, maske }]);
    const l = pruefe(f.s),
      frisch = f.s.lack.every((q) => q === 0);
    const weiter = frisch && (l.gate || schritt === 'aetzen' || schritt === 'abloesen') ? ` ${l.text}` : '';
    setBefund({ text: f.text + weiter, art: l.anschluss && frisch ? 'gut' : null });
    if (l.gate && frisch) {
      loese('gate');
      if (nm === 20) loese('fein');
    }
  };
  const zurueck = (): void => {
    if (verlauf.length < 2) return;
    const v = verlauf.slice(0, -1);
    bild.current = { alt: jetzt.s, neu: v.at(-1)!.s, t: 0.6, schritt: null };
    setRege(true);
    setVerlauf(v);
    setAn(false);
    setBefund({
      text:
        v.length > 1
          ? 'Ein Schritt zurückgenommen. In der Fabrik ginge das nicht.'
          : 'Wieder eine blanke Scheibe.',
    });
  };
  const neu = (groesse = nm): void => {
    const s0 = neueScheibe();
    bild.current = { alt: s0, neu: s0, t: 1, schritt: null };
    setVerlauf([{ s: s0, schritt: null, maske: 'gate' }]);
    setNm(groesse);
    setAn(false);
    setMaske('gate');
    setBefund({ text: `Eine blanke Scheibe. Das Gate soll ${zahl(groesse)} Nanometer breit werden.` });
  };
  const tipp = (): void => {
    const getan = verlauf.slice(1),
      i = getan.length;
    const passt = getan.every(
      (g, k) =>
        REZEPT[k]?.schritt === g.schritt &&
        (REZEPT[k]!.schritt !== 'belichten' || REZEPT[k]!.maske === g.maske),
    );
    if (!passt)
      return setBefund({
        text: 'Du bist vom bewährten Weg abgewichen. Nimm Schritte zurück oder beginne mit einer neuen Scheibe.',
      });
    const r = REZEPT[i];
    if (!r) return setBefund({ text: 'Alles getan. Lege Spannung ans Gate.', art: 'gut' });
    if (r.maske) setMaske(r.maske);
    setBefund({
      text: `Als Nächstes: ${NAME[r.schritt]}${r.maske ? ` mit der Maske „${MASKEN[r.maske]}“` : ''}.`,
    });
  };
  useEffect(() => {
    if (!rege) return;
    const t = setTimeout(() => setRege(false), 1500);
    return () => clearTimeout(t);
  }, [rege, verlauf]);

  const male: Male = (c, b, h, dt, uhr) => {
    const B = bild.current;
    B.t = Math.min(1, B.t + dt / (B.schritt === 'belichten' || B.schritt === 'dotieren' ? 1.3 : 0.7));
    const k = sanft(B.t),
      farbe = epochenfarbe('rechnen').flint;
    const u = Math.min(b / BREITE, (h - 40) / 4.6),
      y0 = h * 0.7,
      xe = (i: number): number => b / 2 + ((i / N - 0.5) * BREITE * b) / BREITE;
    // Spalten auf ganze Bildpunkte, damit durchscheinende Flächen keine Streifen zeigen
    const X = Array.from({ length: N + 1 }, (_, i) => Math.round((i / N) * b));
    // Silizium mit angedeutetem Kristallgitter
    c.fillStyle = '#333c44';
    c.fillRect(0, y0, b, h - y0);
    c.fillStyle = '#46515a';
    const g = Math.max(9, u * 0.2);
    for (let yy = y0 + g * 0.7, r = 0; yy < h; yy += g * 0.86, r++)
      for (let xx = (r % 2) * g * 0.5; xx < b; xx += g) c.fillRect(xx, yy, 1.6, 1.6);
    // Dotierte Zonen
    const dot = B.neu.dotiert,
      frischDot = B.schritt === 'dotieren';
    const tief = u * 0.5;
    for (let i = 0; i < N; i++) {
      if (!dot[i]) continue;
      const a = i;
      while (i + 1 < N && dot[i + 1]) i++;
      const xa = xe(a),
        xb = xe(i + 1),
        war = B.alt.dotiert[a] ? 1 : frischDot ? k : 1;
      const rl = a === 0 ? 0 : tief * 0.6,
        rr = i === N - 1 ? 0 : tief * 0.6;
      c.globalAlpha = 0.9 * war;
      c.fillStyle = farbe;
      c.beginPath();
      c.roundRect(xa, y0 - 1, xb - xa, tief * (0.3 + 0.7 * war), [0, 0, rr, rl]);
      c.fill();
      c.globalAlpha = 1;
    }
    // Schichten je Spalte
    const hoehe: number[] = [];
    for (let i = 0; i < N; i++) {
      const p = B.alt.stapel[i]!,
        q = B.neu.stapel[i]!;
      let y = y0;
      for (let j = 0; j < Math.max(p.length, q.length); j++) {
        const m = (q[j] ?? p[j])![0],
          d = (p[j]?.[1] ?? 0) + ((q[j]?.[1] ?? 0) - (p[j]?.[1] ?? 0)) * k;
        c.fillStyle = FARBE[m];
        c.fillRect(X[i]!, y - d * u, X[i + 1]! - X[i]!, d * u + 0.5);
        y -= d * u;
      }
      hoehe[i] = y;
    }
    // Metall schraffieren, damit es sich auch ohne Farbe abhebt
    c.strokeStyle = 'rgba(27,32,37,.28)';
    c.lineWidth = 1;
    for (let i = 0; i < N; i += 4) {
      const q = B.neu.stapel[i]!;
      if (q.at(-1)?.[0] === 'metall')
        strich(
          c,
          [
            [xe(i), hoehe[i]! + 2],
            [xe(i), hoehe[i]! + q.at(-1)![1] * u * k - 2],
          ],
          'rgba(27,32,37,.22)',
          1,
        );
    }
    // Lack: oben eben, mit unsichtbarem Bild nach dem Belichten
    const oben = Math.min(...hoehe) - u * 0.45;
    for (let i = 0; i < N; i++) {
      const war = B.alt.lack[i]!,
        ist = B.neu.lack[i]!;
      const da = war + (ist - war) * k;
      if (da <= 0.01) continue;
      const D = B.alt.dosis[i]! + (B.neu.dosis[i]! - B.alt.dosis[i]!) * k;
      const steigt = ist > war;
      const yo = steigt ? hoehe[i]! + (oben - hoehe[i]!) * k : oben;
      c.globalAlpha = steigt ? 1 : da;
      c.fillStyle = '#8d7657';
      c.fillRect(X[i]!, yo, X[i + 1]! - X[i]!, hoehe[i]! - yo + 0.5);
      if (D > 0.02) {
        c.globalAlpha *= Math.min(1, D) * 0.55;
        c.fillStyle = '#f3e7cf';
        c.fillRect(X[i]!, yo, X[i + 1]! - X[i]!, hoehe[i]! - yo + 0.5);
      }
      c.globalAlpha = 1;
    }
    // Belichtung: Maske und Strahlen
    if (B.schritt === 'belichten' && B.t < 1) {
      const m = verlauf.at(-1)!.maske,
        sicht = Math.sin(Math.min(1, B.t) * Math.PI),
        my = Math.max(26, oben - u * 1.3);
      for (let i = 0; i < N; i++) {
        const D = B.neu.dosis[i]! - B.alt.dosis[i]!;
        if (D > 0.02) {
          c.globalAlpha = sicht * D * 0.4;
          c.fillStyle = '#ffffff';
          c.fillRect(X[i]!, my, X[i + 1]! - X[i]!, (B.alt.lack[i] ? oben : hoehe[i]!) - my);
        }
        c.globalAlpha = sicht;
        if (OEFFNUNG[m](x(i))) {
          c.globalAlpha = sicht * 0.35;
          c.fillStyle = '#ffffff';
          c.fillRect(X[i]!, 0, X[i + 1]! - X[i]!, my - 10);
        } else {
          c.fillStyle = TISCH.kreide;
          c.fillRect(X[i]!, my - 10, X[i + 1]! - X[i]!, 10);
        }
      }
      c.globalAlpha = sicht;
      schreib(c, `Maske: ${MASKEN[m]}`, 14, my - 20, { g: 12, farbe: TISCH.kreide });
      c.globalAlpha = 1;
    }
    // Ionenregen beim Dotieren
    if (frischDot && B.t < 1) {
      c.globalAlpha = Math.sin(B.t * Math.PI);
      for (let i = 0; i < 150; i++) {
        const xi = (i * 73) % N,
          v = (i * 0.137 + B.t * 2.4) % 1,
          frei = dot[xi] && !B.alt.dotiert[xi],
          ende = frei ? y0 + tief * 0.6 : hoehe[xi]!;
        const y = 10 + (ende - 10) * v;
        strich(
          c,
          [
            [xe(xi), y - 12],
            [xe(xi), y],
          ],
          frei ? farbe : TISCH.leise,
          1.6,
        );
      }
      c.globalAlpha = 1;
    }
    // Fertiger Schalter
    if (lage.anschluss && B.t >= 1) {
      const gi = jetzt.s.stapel.map((q, i) => (q.some(([m]) => m === 'poly') ? i : -1)).filter((i) => i >= 0),
        a = xe(gi[0]!),
        e = xe(gi.at(-1)! + 1);
      const yg = y0 - u * 0.4;
      schreib(c, an ? 'Gate +' : 'Gate 0', (a + e) / 2, yg, {
        g: Math.max(11, u * 0.17),
        fett: 680,
        mitte: true,
        basis: 'middle',
        farbe: TISCH.grund,
      });
      if (an) {
        c.fillStyle = farbe;
        c.fillRect(a - 2, y0 - 1, e - a + 4, Math.max(4, u * 0.09));
        const l = b / 2 - 2.5 * (b / BREITE),
          r = b / 2 + 2.5 * (b / BREITE),
          top = y0 - u * 0.38,
          lang = 2 * (y0 + u * 0.12 - top) + (r - l);
        for (let i = 0; i < 16; i++) {
          let w = ((uhr * 0.35 + i / 16) % 1) * lang;
          const ab = y0 + u * 0.06 - top;
          const p: [number, number] =
            w < ab
              ? [l, top + w]
              : (w -= ab) < r - l
                ? [l + w, y0 + u * 0.06]
                : [r, y0 + u * 0.06 - (w - (r - l))];
          scheibe(c, p[0], p[1], Math.max(3.5, u * 0.06), TISCH.grund);
          scheibe(c, p[0], p[1], Math.max(2.5, u * 0.042), TISCH.weiss);
        }
      }
    }
    // Maßstab
    const m0 = b - 18 - b / BREITE;
    strich(
      c,
      [
        [m0, h - 24],
        [m0 + b / BREITE, h - 24],
      ],
      TISCH.kreide,
      2,
    );
    strich(
      c,
      [
        [m0, h - 29],
        [m0, h - 19],
      ],
      TISCH.kreide,
      2,
    );
    strich(
      c,
      [
        [m0 + b / BREITE, h - 29],
        [m0 + b / BREITE, h - 19],
      ],
      TISCH.kreide,
      2,
    );
    schreib(c, `${zahl(nm)} nm`, m0 + b / BREITE / 2, h - 36, {
      g: 13,
      fett: 600,
      mitte: true,
      farbe: TISCH.kreide,
    });
    // Legende
    let lx = 16;
    for (const [name, f] of [
      ['Silizium', '#46515a'],
      ['dotiert', farbe],
      ['Glas', FARBE.oxid],
      ['Leitschicht', FARBE.poly],
      ['Metall', FARBE.metall],
      ['Lack', '#8d7657'],
    ] as const) {
      c.fillStyle = f;
      c.fillRect(lx, h - 26, 11, 11);
      c.font = "480 12px 'Geologica Variable', sans-serif";
      schreib(c, name, lx + 16, h - 16, { g: 12, farbe: TISCH.kreide });
      lx += c.measureText(name).width + 32;
      if (lx > m0 - 60) break;
    }
  };
  const L = LICHT.find((l) => l.id === licht)!;
  return (
    <>
      <Tisch>
        <Flaeche
          label={`Querschnitt durch eine Siliziumscheibe nach ${viele(verlauf.length - 1, 'einem Schritt', 'Schritten')}. ${lage.text}`}
          male={male}
          laeuft={rege || an}
        />
      </Tisch>
      <Griffe>
        <div className={s.anlagen} role="group" aria-label="Prozessschritte">
          {ANLAGEN.map((a) => (
            <button key={a.id} type="button" onClick={() => tue(a.id)}>
              {a.name}
            </button>
          ))}
        </div>
        {lage.anschluss && jetzt.s.lack.every((q) => !q) && (
          <Schalter
            an={an}
            onWechsel={(v) => {
              setAn(v);
              klang('schalter');
              if (!v) loese('schalter');
              setBefund({
                text: v
                  ? 'Das Feld zieht Elektronen unter das Gate. Source und Drain sind verbunden, Strom fließt.'
                  : 'Ohne Spannung verschwindet der Kanal, der Strom ist aus. So arbeitet jeder Schalter in deinem Telefon.',
                art: 'gut',
              });
            }}
          >
            Spannung am Gate
          </Schalter>
        )}
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <div className={s.knoepfe}>
          <Knopf klein onClick={tipp}>
            Tipp
          </Knopf>
          <Knopf klein disabled={verlauf.length < 2} onClick={zurueck}>
            Einen Schritt zurück
          </Knopf>
          <Knopf klein icon="neustart" onClick={() => neu()}>
            Neue Scheibe
          </Knopf>
        </div>
        <Gruppe titel="Maske">
          <Segmente
            label="Maske"
            wert={maske}
            optionen={(Object.keys(MASKEN) as Maske[]).map((m) => ({ wert: m, name: MASKEN[m] }))}
            onWahl={setMaske}
          />
        </Gruppe>
        <Gruppe titel="Breite des Gates">
          <Segmente
            label="Breite des Gates"
            wert={String(nm)}
            optionen={GROESSEN.map((g) => ({ wert: String(g), name: `${zahl(g)} nm` }))}
            onWahl={(v) => neu(Number(v))}
          />
          <p className="lese">{VERGLEICH[nm]}.</p>
        </Gruppe>
        <Gruppe titel="Lichtquelle">
          <Segmente
            label="Lichtquelle"
            wert={licht}
            optionen={LICHT.map((l) => ({ wert: l.id, name: `${zahl(l.nm, l.nm < 100 ? 1 : 0)} nm` }))}
            onWahl={setLicht}
          />
          <Messwerte>
            <Messwert name="Quelle" wert={L.name} />
            <Messwert
              name="Feinste einzelne Linie"
              wert={`etwa ${zahl(Math.round(grenze(licht)))}`}
              einheit="nm"
              warnung={grenze(licht) > nm}
            />
            <Messwert name="In der Fertigung seit etwa" wert={L.jahr} />
          </Messwerte>
        </Gruppe>
      </Steuerung>
    </>
  );
}
