import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { klang } from '../../core/klang.ts';
import { viele, zahl } from '../../core/time.ts';
import { zufall } from '../../core/zufall.ts';
import { sanft } from '../../three/buehne.ts';
import { Bau, dreh, kasten, kugel, ring, rohr, zyl } from '../../three/kit.ts';
import { stab } from '../../three/landschaft.ts';
import { neuerStoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler, Segmente, cx } from '../../ui/index.tsx';
import { Kurve } from '../kurven.tsx';
import {
  AUFWAND,
  FARBE_JE_GANG,
  FARBE_MAX,
  VORLAGE,
  guete,
  jeExemplar,
  lohntAb,
  menge,
  mitFehler,
  nachDruck,
  type Guete,
} from '../modelle/druck.ts';
import { Befund, Griffe, Gruppe, Leinwand, Steuerung, Tisch, useLabor, useProgramm } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './druckpresse.module.css';

const WORT = 'buchdruck';
export const text: VersuchsText = {
  aufgaben: {
    satz: 'Setze das Wort „buchdruck“ und drucke es sauber und ohne Fehler.',
    korrektur: 'Finde in einem fertigen Satz die Letter, die auf dem Kopf steht, und tausche sie aus.',
    auflage: 'Finde die kleinste Auflage, ab der sich der Satz einer Seite lohnt.',
  },
  erklaerung: [
    'Eine Letter trägt ihr Zeichen spiegelverkehrt, denn der Druck dreht es um. Ein b sieht im Setzkasten aus wie ein d, und auf den Kopf gestellt wird es zum q. Setzer lasen ihre Zeilen deshalb kopfüber, dann laufen sie wenigstens von links nach rechts.',
    'Die Farbe muss am Metall haften und darf nicht zerlaufen. Gutenberg rieb Ruß in gekochtes Leinöl. Zu wenig Farbe lässt Lücken, zu viel läuft in die Rundungen.',
    'Der Zug am Bengel dreht eine Schraube. Sie verwandelt den weiten Weg des Arms in einen kurzen, kräftigen Druck auf die ganze Seite, wie in einer Weinpresse.',
    'Der Satz kostet einmal viel Zeit, jeder weitere Abzug fast keine. Ein Fehler wird einmal verbessert und stimmt dann in jedem Exemplar. Danach wandern die Lettern zurück in den Kasten und tragen die nächste Seite.',
  ],
  vereinfacht:
    'Die Zeiten für Schreiben, Setzen und Drucken sind gerundete Annahmen. Preise für Papier, Lettern und Presse fehlen. Wegen dieser Kosten druckte man selten weniger als ein paar Hundert Stück.',
  quellen: ['fuessel-2005', 'febvre-1976', 'eisenstein-1979', 'buringh-2009'],
};

const ABC = [...'abcdefghijklmnopqrstuvwxyz'];
const BLATT: [number, number] = [560, 760];

/** Zeichnet Zeilen als Satzspiegel; einzelne Zeilen groß, mehrere als Block */
function setze(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  zeilen: string[],
  einzeln: (t: string, x: number, y: number) => void,
): void {
  const lang = Math.max(7, ...zeilen.map((z) => z.length));
  const g = Math.min(b / (lang * 0.62), h / (zeilen.length * 1.5));
  c.font = `600 ${g}px 'Literata Variable', serif`;
  c.textBaseline = 'alphabetic';
  const oben = h / 2 - ((zeilen.length - 1) * g * 1.28) / 2 + g * 0.3;
  zeilen.forEach((z, i) => {
    let x = (b - c.measureText(z).width) / 2;
    for (const t of z) {
      einzeln(t, x, oben + i * g * 1.28);
      x += c.measureText(t).width;
    }
  });
}

function druckbild(
  cv: HTMLCanvasElement,
  zeilen: string[] | null,
  farbe: number,
  kraft: number,
  saat: number,
): void {
  const [b, h] = BLATT;
  cv.width = b;
  cv.height = h;
  const c = cv.getContext('2d')!,
    z = zufall(saat);
  c.fillStyle = '#efe7d3';
  c.fillRect(0, 0, b, h);
  c.globalAlpha = 0.05;
  c.strokeStyle = '#6b5c3c';
  for (let y = 4; y < h; y += 9) c.strokeRect(-2, y, b + 4, 0.5);
  c.globalAlpha = 1;
  if (!zeilen) return;
  const o = document.createElement('canvas');
  o.width = b;
  o.height = h;
  const d = o.getContext('2d')!,
    m = menge(farbe, kraft);
  d.fillStyle = d.strokeStyle = '#15110d';
  d.lineJoin = 'round';
  setze(d, b, h, zeilen, (t, x, y) => {
    d.globalAlpha = Math.min(1, 0.25 + m * 0.75);
    d.fillText(t, x, y);
    if (m > 1.1) {
      d.lineWidth = (m - 1.1) * 13;
      d.strokeText(t, x, y);
    }
  });
  d.globalAlpha = 1;
  // Fehlstellen bei wenig Farbe, Spritzer bei zu viel
  d.globalCompositeOperation = 'destination-out';
  const loch = Math.round(Math.max(0, 1.05 - m) * 5200);
  for (let i = 0; i < loch; i++) {
    d.beginPath();
    d.arc(z() * b, z() * h, 0.6 + z() * 3.4 * Math.max(0.2, 1 - m), 0, 7);
    d.fill();
  }
  d.globalCompositeOperation = 'source-over';
  if (m > 1.5)
    for (let i = 0; i < (m - 1.4) * 60; i++) {
      d.globalAlpha = 0.5 + z() * 0.5;
      d.beginPath();
      d.ellipse(b * (0.12 + z() * 0.76), h * (0.3 + z() * 0.4), 1 + z() * 5, 1 + z() * 3, z() * 3, 0, 7);
      d.fill();
    }
  c.globalCompositeOperation = 'multiply';
  c.drawImage(o, 0, 0);
  c.globalCompositeOperation = 'source-over';
}

interface Bank extends Werkbank {
  form(zeilen: string[], farbe: number): void;
  faerbe(danach: () => void): void;
  drucke(malen: (cv: HTMLCanvasElement) => void, kraft: number, danach: () => void): void;
  frei(): boolean;
}

function Letter({
  zeichen,
  onClick,
  gewaehlt,
  name,
}: {
  zeichen: string;
  onClick: () => void;
  gewaehlt?: boolean;
  name: string;
}) {
  return (
    <button
      type="button"
      className={cx(s.letter, zeichen === ' ' && s.blind)}
      aria-label={name}
      aria-pressed={gewaehlt}
      onClick={onClick}
    >
      <span aria-hidden="true">{zeichen === ' ' ? '\u00a0' : zeichen}</span>
    </button>
  );
}

export default function Druckpresse() {
  const { loese } = useLabor();
  const r = useProgramm<Bank>(baue);
  const [modus, setModus] = useState<'satz' | 'fehler'>('satz');
  const [phase, setPhase] = useState<'setzen' | 'presse'>('setzen');
  const [zeile, setZeile] = useState('');
  const [saat, setSaat] = useState(4);
  const [form, setForm] = useState(() => mitFehler(4).zeilen);
  const [wahl, setWahl] = useState<[number, number] | null>(null);
  const [farbe, setFarbe] = useState(0);
  const [kraft, setKraft] = useState(0.7);
  const [arbeitet, setArbeitet] = useState(false);
  const [abzug, setAbzug] = useState<{
    zeilen: string[];
    farbe: number;
    kraft: number;
    nr: number;
    guete: Guete;
  } | null>(null);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Tippe auf die Lettern im Kasten. Sie sind spiegelverkehrt, die Zeile wächst von rechts nach links.',
  });
  const [auflage, setAuflage] = useState(1);
  const [aufwand, setAufwand] = useState(AUFWAND);
  const blatt = useRef<HTMLCanvasElement>(null);
  const zeilen = useMemo(() => (modus === 'satz' ? [zeile] : form), [modus, zeile, form]);

  useEffect(() => {
    r.p.current?.form(zeilen, farbe);
  }, [zeilen, farbe, r.da, r.p, phase]);
  useEffect(() => {
    if (blatt.current && abzug) druckbild(blatt.current, abzug.zeilen, abzug.farbe, abzug.kraft, abzug.nr);
  }, [abzug]);

  const nimm = (c: string): void => {
    klang('klick');
    if (modus === 'satz') {
      setZeile((z) => (z.length < 14 ? z + c : z));
      return;
    }
    if (!wahl)
      return setBefund({ text: 'Tippe zuerst in der Form auf die Letter, die du austauschen willst.' });
    const [i, k] = wahl;
    setForm(form.map((z, j) => (j === i ? z.slice(0, k) + c + z.slice(k + 1) : z)));
    setWahl(null);
    setBefund({ text: 'Ausgetauscht. Ein neuer Abzug zeigt, ob es die richtige war.' });
  };
  const faerbe = (): void => {
    const p = r.p.current;
    if (!p?.frei()) return;
    setArbeitet(true);
    p.faerbe(() => {
      setFarbe((f) => Math.min(FARBE_MAX, f + FARBE_JE_GANG));
      setArbeitet(false);
    });
  };
  const drucke = (): void => {
    const p = r.p.current;
    if (!p?.frei()) return;
    const nr = (abzug?.nr ?? 0) + 1,
      g = guete(farbe, kraft),
      f = farbe,
      z = [...zeilen];
    setArbeitet(true);
    p.drucke(
      (cv) => druckbild(cv, z, f, kraft, nr),
      kraft,
      () => {
        setArbeitet(false);
        setAbzug({ zeilen: z, farbe: f, kraft, nr, guete: g });
        setFarbe(nachDruck(f));
        if (g === 'leer')
          setBefund({ text: 'Fast nichts zu sehen. Auf der Form ist keine Farbe.', art: 'schlecht' });
        else if (g === 'blass')
          setBefund({ text: 'Zu blass. Färbe noch einmal ein oder zieh kräftiger.', art: 'schlecht' });
        else if (g === 'verschmiert')
          setBefund({
            text: 'Verschmiert. Zu viel Farbe oder zu viel Kraft, sie quillt über die Ränder.',
            art: 'schlecht',
          });
        else if (modus === 'satz') {
          if (z[0] === WORT) {
            loese('satz');
            setBefund({
              text: 'Sauber gedruckt und richtig herum zu lesen. Den zweiten Abzug gibt es jetzt fast geschenkt.',
              art: 'gut',
            });
          } else {
            const i = [...WORT].findIndex((c, k) => z[0]![k] !== c);
            setBefund({
              text:
                z[0] && z[0].length <= WORT.length && i >= 0 && z[0][i]
                  ? `Gut gedruckt, aber da steht „${z[0]}“. An ${i + 1}. Stelle liegt ein ${z[0][i]} statt eines ${WORT[i]}.`
                  : `Gut gedruckt. Da steht „${z[0]}“.`,
              art: i >= 0 && z[0]?.[i] ? 'schlecht' : 'gut',
            });
          }
        } else if (z.join('\n') === VORLAGE.join('\n')) {
          loese('korrektur');
          setBefund({
            text: 'Fehlerfrei. Einmal verbessert, steht es ab jetzt in jedem Exemplar richtig.',
            art: 'gut',
          });
        } else
          setBefund({
            text: 'Der Probeabzug ist gut zu lesen. Ein Buchstabe stimmt nicht. Such ihn auf dem Blatt und danach spiegelverkehrt in der Form.',
          });
      },
    );
  };
  const wechsle = (m: 'satz' | 'fehler'): void => {
    setModus(m);
    setWahl(null);
    setAbzug(null);
    setFarbe(0);
    setPhase(m === 'satz' ? 'setzen' : 'presse');
    setBefund({
      text:
        m === 'satz'
          ? 'Tippe auf die Lettern im Kasten.'
          : 'Diese Seite ist fertig gesetzt und liegt schon in der Presse. Mach einen Probeabzug.',
    });
  };
  const ab = lohntAb(aufwand);
  const setzeAuflage = (n: number, a = aufwand): void => {
    setAuflage(n);
    if (n === lohntAb(a)) loese('auflage');
  };
  const kurve = (f: (n: number) => number): [number, number][] =>
    Array.from({ length: 41 }, (_, i): [number, number] => [
      (i / 40) * 3,
      Math.min(8, f(10 ** ((i / 40) * 3))),
    ]);
  const m = menge(farbe, 1);
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Hölzerne Handpresse. ${m < 0.1 ? 'Die Form ist ohne Farbe.' : 'Die Form ist eingefärbt.'}`}
        />
        {phase === 'setzen' && (
          <div className={s.werkstatt}>
            <div
              className={s.form}
              role="group"
              aria-label={`Gesetzte Zeilen, spiegelverkehrt: ${zeilen.join(', ') || 'noch leer'}`}
            >
              {modus === 'satz' ? (
                <div className={s.zeile}>
                  {[...zeile].map((c, k) => (
                    <Letter
                      key={k}
                      zeichen={c}
                      name={`${k + 1}. Letter ${c === ' ' ? 'Zwischenraum' : c}, herausnehmen`}
                      onClick={() => setZeile(zeile.slice(0, k) + zeile.slice(k + 1))}
                    />
                  ))}
                  {!zeile && <span className={s.leer}>Hier entsteht die Zeile</span>}
                </div>
              ) : (
                form.map((z, i) => (
                  <div className={s.zeile} key={i}>
                    {[...z].map((c, k) => (
                      <Letter
                        key={k}
                        zeichen={c}
                        name={`Zeile ${i + 1}, ${k + 1}. Letter ${c === ' ' ? 'Zwischenraum' : c}`}
                        gewaehlt={wahl?.[0] === i && wahl[1] === k}
                        onClick={() => setWahl([i, k])}
                      />
                    ))}
                  </div>
                ))
              )}
            </div>
            <div className={s.kasten} role="group" aria-label="Setzkasten">
              {[...ABC, ' '].map((c) => (
                <div className={s.fach} key={c}>
                  <Letter
                    zeichen={c}
                    name={c === ' ' ? 'Zwischenraum' : `Letter ${c}`}
                    onClick={() => nimm(c)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </Tisch>
      <Griffe>
        {phase === 'setzen' ? (
          <>
            <Knopf
              art="haupt"
              disabled={!zeilen.join('').trim()}
              onClick={() => {
                klang('dumpf');
                setPhase('presse');
                setBefund({
                  text: 'Die Form liegt in der Presse. Färbe sie ein, leg Kraft in den Zug und drucke.',
                });
              }}
            >
              In die Presse legen
            </Knopf>
            {modus === 'satz' && (
              <Knopf disabled={!zeile} onClick={() => setZeile(zeile.slice(0, -1))}>
                Letzte Letter zurück
              </Knopf>
            )}
          </>
        ) : (
          <>
            <Knopf onClick={faerbe} disabled={arbeitet || !r.da}>
              Einfärben
            </Knopf>
            <Knopf art="haupt" onClick={drucke} disabled={arbeitet || !r.da}>
              Drucken
            </Knopf>
            <Knopf art="still" disabled={arbeitet} onClick={() => setPhase('setzen')}>
              Zurück zum Satz
            </Knopf>
            <Regler
              label="Zug am Bengel"
              wert={kraft}
              min={0.3}
              max={1.3}
              schritt={0.1}
              text={kraft < 0.55 ? 'sanft' : kraft < 0.95 ? 'kräftig' : 'mit aller Kraft'}
              onWert={setKraft}
            />
          </>
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Arbeit"
          wert={modus}
          optionen={[
            { wert: 'satz', name: 'Zeile setzen' },
            { wert: 'fehler', name: 'Fehler suchen' },
          ]}
          onWahl={wechsle}
        />
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        {abzug && (
          <Gruppe titel={`Abzug ${abzug.nr}`}>
            <canvas
              ref={blatt}
              className={s.abzug}
              role="img"
              aria-label={`Abzug, ${abzug.guete}: ${abzug.zeilen.join(' / ')}`}
              style={{ aspectRatio: modus === 'satz' ? '560 / 300' : '560 / 500', objectFit: 'cover' }}
            />
            {modus === 'fehler' && (
              <Knopf
                klein
                onClick={() => {
                  const n = saat + 1;
                  setSaat(n);
                  setForm(mitFehler(n).zeilen);
                  setAbzug(null);
                  setWahl(null);
                  setBefund({ text: 'Neue Form, neuer Fehler.' });
                }}
              >
                Andere Form mit Fehler
              </Knopf>
            )}
          </Gruppe>
        )}
        <Gruppe titel="Schreiben oder drucken?">
          <Kurve
            label={`Arbeitszeit je Exemplar einer Seite. Abschreiben ${zahl(aufwand.schreiben, 1)} Stunden, gedruckt bei Auflage ${auflage} ${zahl(jeExemplar(auflage, aufwand), 1)} Stunden.`}
            reihen={[
              { p: kurve(() => aufwand.schreiben), gestrichelt: true, name: 'geschrieben' },
              { p: kurve((n) => jeExemplar(n, aufwand)), name: 'gedruckt' },
            ]}
            x={[0, 3]}
            y={[0, 9.4]}
            xName="Auflage"
            yName="Stunden je Exemplar"
            xMarken={[
              [0, '1'],
              [1, '10'],
              [2, '100'],
              [3, '1000'],
            ]}
            yMarken={[
              [2, '2'],
              [4, '4'],
              [6, '6'],
              [8, '8'],
            ]}
            punkt={[Math.log10(auflage), Math.min(8, jeExemplar(auflage, aufwand))]}
          />
          <Regler
            label="Auflage"
            wert={Math.round(Math.log10(auflage) * 100)}
            min={0}
            max={300}
            text={`${zahl(auflage)} Stück`}
            onWert={(v) => setzeAuflage(Math.max(1, Math.round(10 ** (v / 100))))}
          />
          <Regler
            label="Eine Seite abschreiben dauert"
            wert={aufwand.schreiben}
            min={1}
            max={5}
            schritt={0.5}
            text={`${zahl(aufwand.schreiben, 1)} Stunden`}
            onWert={(schreiben) => setAufwand({ ...aufwand, schreiben })}
          />
          <p className="lese">
            {auflage < ab
              ? `Bei ${auflage === 1 ? 'einem Stück' : `${auflage} Stück`} ist der Schreiber schneller.`
              : auflage === ab
                ? `Ab ${ab} Stück gewinnt die Presse. So wenige genügen.`
                : `Gedruckt kostet jedes Blatt nur ${jeExemplar(auflage, aufwand) < 1 ? viele(Math.max(1, Math.round(jeExemplar(auflage, aufwand) * 60)), 'eine Minute', 'Minuten') : `${zahl(jeExemplar(auflage, aufwand), 1)} Stunden`} Arbeit.`}
          </p>
        </Gruppe>
      </Steuerung>
    </>
  );
}

const BX = 1.12,
  BY = 0.86,
  FB = 0.4,
  FH = 0.54;
function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [-0.62, 0.46, 1],
    ziel: [0.5, 1.02, 0],
    rahmen: [1.5, 1.14],
    neigung: [0.7, 1.5],
    licht: [-2.2, 3.4, 2.6],
    belichtung: 1.25,
  }) as Bank;
  const f = new Bau();
  // Gestell: Wangen, Krone, Oberbalken, Füße
  for (const z of [-0.5, 0.5]) {
    f.nimm(kasten(0.22, 2.02, 0.16, 0.012, 'y'), 'holz', [0, 1.01, z]);
    f.nimm(kasten(0.86, 0.12, 0.2, 0.015), 'holzDunkel', [0, 0.06, z]);
    for (const s of [-1, 1]) f.nimm(stab([s * 0.34, 0.1, z], [s * 0.1, 0.5, z], 0.035), 'holzDunkel');
  }
  f.nimm(kasten(0.28, 0.17, 1.32, 0.015, 'z'), 'holz', [0, 2.02, 0]);
  f.nimm(kasten(0.26, 0.2, 0.86, 0.012, 'z'), 'holzDunkel', [0, 1.62, 0]);
  f.nimm(kasten(0.24, 0.06, 0.86, 0.01, 'z'), 'holzDunkel', [0, 1.26, 0]);
  f.nimm(zyl(0.1, 0.1, 0.05, 32), 'messing', [0, 1.51, 0]);
  // Karrenbahn mit Stütze
  for (const z of [-0.2, 0.2]) f.nimm(kasten(2.3, 0.07, 0.06, 0.008), 'holzHell', [0.72, BY - 0.115, z]);
  f.nimm(kasten(0.07, 0.07, 0.5, 0.008), 'holzDunkel', [1.78, BY - 0.18, 0]);
  for (const z of [-0.2, 0.2])
    f.nimm(kasten(0.08, BY - 0.21, 0.08, 0.01, 'y'), 'holzDunkel', [1.78, (BY - 0.21) / 2, z]);
  f.nimm(kasten(0.2, 0.08, 0.86, 0.01, 'z'), 'holzDunkel', [0, BY - 0.19, 0]);
  // Farbtisch
  f.nimm(kasten(0.42, 0.05, 0.4, 0.01), 'holzDunkel', [0.62, 0.62, 0.78]);
  for (const [x, z] of [
    [0.46, 0.63],
    [0.78, 0.63],
    [0.46, 0.93],
    [0.78, 0.93],
  ])
    f.nimm(kasten(0.05, 0.6, 0.05, 0.006, 'y'), 'holzDunkel', [x!, 0.3, z!]);
  f.nimm(
    zyl(0.16, 0.16, 0.012, 36),
    neuerStoff('glatt', { farbe: '#0e0d0c', rau: 0.2 }),
    [0.62, 0.652, 0.78],
  );
  b.gruppe.add(f.fertig());

  // Spindel, Bengel, Tiegel
  const spindel = new THREE.Group(),
    sb = new Bau();
  sb.nimm(zyl(0.05, 0.05, 0.62, 28), 'eisen', [0, 0.26, 0]);
  const gewinde: [number, number, number][] = [];
  for (let i = 0; i <= 120; i++)
    gewinde.push([
      Math.cos((i / 120) * 6 * 6.283) * 0.052,
      0.18 + (i / 120) * 0.36,
      Math.sin((i / 120) * 6 * 6.283) * 0.052,
    ]);
  sb.nimm(rohr(gewinde, 0.013, { stuecke: 260, seg: 8 }), 'eisen');
  sb.nimm(kasten(0.13, 0.12, 0.13, 0.02), 'schmiedeeisen', [0, 0.02, 0]);
  sb.nimm(
    rohr(
      [
        [0, 0.02, 0],
        [-0.3, 0.02, 0],
        [-0.56, 0.03, 0.04],
      ],
      0.019,
    ),
    'eisen',
  );
  sb.nimm(zyl(0.032, 0.036, 0.3, 24), 'holzHell', [-0.68, 0.034, 0.055], [0, 7, 90]);
  spindel.add(sb.fertig());
  spindel.position.set(0, 1.36, 0);
  b.gruppe.add(spindel);
  const tiegel = new THREE.Group(),
    tb = new Bau();
  tb.nimm(kasten(0.17, 0.3, 0.17, 0.012, 'y'), 'holz', [0, 0.21, 0]);
  tb.nimm(kasten(0.6, 0.075, 0.46, 0.012, 'x'), 'holzDunkel', [0, 0.02, 0]);
  tb.nimm(kasten(0.56, 0.018, 0.43, 0.004, 'x'), 'messing', [0, -0.025, 0]);
  for (const x of [-0.24, 0.24])
    for (const z of [-0.18, 0.18])
      tb.nimm(stab([x, 0.05, z], [Math.sign(x) * 0.07, 0.32, Math.sign(z) * 0.07], 0.007, 8), 'seil');
  tiegel.add(tb.fertig());
  b.gruppe.add(tiegel);

  // Karren mit Form, Deckel und Bogen
  const karren = new THREE.Group(),
    kb = new Bau();
  kb.nimm(kasten(0.74, 0.03, 0.56, 0.006, 'x'), 'holz', [0, -0.055, 0]);
  for (const z of [-0.265, 0.265]) kb.nimm(kasten(0.74, 0.07, 0.03, 0.006), 'holz', [0, -0.02, z]);
  for (const x of [-0.355, 0.355]) kb.nimm(kasten(0.03, 0.07, 0.5, 0.006), 'holz', [x, -0.02, 0]);
  kb.nimm(kasten(0.68, 0.03, 0.5, 0.004, 'x'), 'granit', [0, -0.026, 0]);
  for (const z of [-1, 1])
    kb.nimm(kasten(FH + 0.05, 0.022, 0.025, 0.003), 'eisen', [0, 0.003, z * (FB / 2 + 0.012)]);
  for (const x of [-1, 1])
    kb.nimm(kasten(0.025, 0.022, FB + 0.05, 0.003), 'eisen', [x * (FH / 2 + 0.012), 0.003, 0]);
  karren.add(kb.fertig());
  b.gruppe.add(karren);
  const px = 640;
  const bildflaeche = (
    farbe: string,
    metall: number,
    rau: number,
  ): { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; m: THREE.Mesh } => {
    const cv = document.createElement('canvas');
    cv.width = Math.round((px * FB) / FH);
    cv.height = px;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    // u läuft nach +z, v nach −x; von oben gesehen steht die Schrift also spiegelverkehrt
    const g = new THREE.BufferGeometry();
    const x = FH / 2,
      z = FB / 2;
    g.setAttribute('position', new THREE.Float32BufferAttribute([x, 0, -z, x, 0, z, -x, 0, z, -x, 0, -z], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({
        map: tex,
        color: farbe,
        metalness: metall,
        roughness: rau,
        side: THREE.DoubleSide,
      }),
    );
    m.receiveShadow = true;
    return { cv, tex, m };
  };
  const form = bildflaeche('#ffffff', 0.35, 0.5);
  form.m.position.y = 0.0145;
  karren.add(form.m);
  const deckel = new THREE.Group(),
    db = new Bau();
  for (const z of [-0.255, 0.255]) db.nimm(kasten(0.68, 0.018, 0.022, 0.003), 'holzHell', [-0.36, 0, z]);
  for (const x of [-0.02, -0.7]) db.nimm(kasten(0.022, 0.018, 0.53, 0.003), 'holzHell', [x, 0, 0]);
  db.nimm(kasten(0.68, 0.004, 0.5, 0.001), 'leinen', [-0.36, 0.004, 0]);
  for (const z of [-0.18, 0.18]) db.nimm(zyl(0.012, 0.012, 0.08, 12), 'eisen', [0, -0.004, z], [90, 0, 0]);
  deckel.add(db.fertig());
  deckel.position.set(0.36, 0.026, 0);
  karren.add(deckel);
  const bogen = bildflaeche('#ffffff', 0, 0.92);
  bogen.m.position.set(-0.36, -0.004, 0);
  bogen.m.scale.set(1.1, 1, 1.14);
  deckel.add(bogen.m);
  druckbild(bogen.cv, null, 0, 0, 1);
  // Farbballen
  const ballen = [0, 1].map((i) => {
    const g = new THREE.Group(),
      q = new Bau();
    q.nimm(kugel(0.085, [1, 0.72, 1]), 'leder', [0, 0.06, 0]);
    q.nimm(ring(0.045, 0.012, 28, 8), 'seil', [0, 0.115, 0], [90, 0, 0]);
    q.nimm(
      dreh(
        [
          [0.02, 0.11],
          [0.02, 0.2],
          [0.035, 0.24],
          [0.032, 0.3],
          [0, 0.305],
        ],
        24,
      ),
      'holz',
    );
    g.add(q.fertig());
    g.userData.ruhe = new THREE.Vector3(0.52 + i * 0.2, 0.66, 0.78 - i * 0.06);
    g.position.copy(g.userData.ruhe as THREE.Vector3);
    b.gruppe.add(g);
    return g;
  });

  b.form = (zeilen, farbe) => {
    const c = form.cv.getContext('2d')!,
      w = form.cv.width,
      h = form.cv.height;
    c.fillStyle = '#7b8388';
    c.fillRect(0, 0, w, h);
    const g = Math.min(1, farbe / 0.9);
    setze(c, w, h, zeilen, (t, x, y) => {
      c.fillStyle = '#4c5358';
      c.fillText(t, x + 3, y + 3);
      c.fillStyle = `rgb(${Math.round(214 - 200 * g)},${Math.round(220 - 207 * g)},${Math.round(222 - 210 * g)})`;
      c.fillText(t, x, y);
    });
    form.tex.needsUpdate = true;
    u.anstoss();
  };
  let akt: {
    art: 'farbe' | 'druck';
    t: number;
    kraft: number;
    malen?: (cv: HTMLCanvasElement) => void;
    danach: () => void;
    gemalt?: boolean;
    klang?: number;
  } | null = null;
  b.frei = () => !akt;
  b.faerbe = (danach) => {
    akt = { art: 'farbe', t: 0, kraft: 0, danach };
    u.anstoss();
  };
  b.drucke = (malen, kraft, danach) => {
    akt = { art: 'druck', t: 0, kraft, malen, danach };
    u.anstoss();
  };
  const AUF = -112 * (Math.PI / 180);
  const teil = (t: number, a: number, e: number): number =>
    sanft(Math.min(1, Math.max(0, (t - a) / (e - a))));
  const stelle = (zu: number, ein: number, zug: number, kraft: number): void => {
    deckel.rotation.z = AUF * (1 - zu);
    karren.position.set(BX * (1 - ein), BY, 0);
    spindel.rotation.y = 0.35 + zug * (0.75 + kraft * 0.65);
    spindel.position.y = 1.36 - zug * 0.026;
    tiegel.position.y = 0.945 - zug * 0.026;
  };
  stelle(0, 0, 0, 0);
  b.bewege = (dt) => {
    if (!akt) return false;
    const a = akt,
      dauer = a.art === 'farbe' ? 1.5 : 3.6;
    a.t += (dt / dauer) * (u.ruhig ? 6 : 1);
    const t = Math.min(1, a.t);
    if (a.art === 'farbe') {
      ballen.forEach((g, i) => {
        const r0 = g.userData.ruhe as THREE.Vector3;
        const hin = teil(t, 0, 0.2) * (1 - teil(t, 0.82, 1));
        const q = Math.min(1, Math.max(0, (t - 0.2) / 0.62)),
          hops = Math.abs(Math.sin((q * 4 + i * 0.5) * Math.PI));
        const zx = BX - 0.2 + q * 0.4 + (i ? 0.04 : -0.04),
          zz = (i ? 0.1 : -0.1) + Math.sin(q * 9) * 0.03;
        g.position.set(
          r0.x + (zx - r0.x) * hin,
          r0.y + (BY + 0.02 - r0.y) * hin + Math.sin(hin * Math.PI) * 0.25 + hin * hops * 0.09,
          r0.z + (zz - r0.z) * hin,
        );
      });
      const n = Math.floor(t * 7);
      if (n !== a.klang && n > 1 && n < 6) klang('tropfen');
      a.klang = n;
    } else {
      stelle(
        teil(t, 0, 0.18) * (1 - teil(t, 0.82, 1)),
        teil(t, 0.18, 0.36) * (1 - teil(t, 0.64, 0.82)),
        teil(t, 0.36, 0.48) * (1 - teil(t, 0.52, 0.62)),
        a.kraft,
      );
      if (t > 0.5 && !a.gemalt) {
        a.gemalt = true;
        klang('presse');
        a.malen?.(bogen.cv);
        bogen.tex.dispose();
        bogen.tex.needsUpdate = true;
      }
    }
    if (a.t >= 1) {
      akt = null;
      a.danach();
    }
    return true;
  };
  b.form([''], 0);
  return b;
}
