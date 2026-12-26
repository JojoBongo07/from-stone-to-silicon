import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme } from '../../core/zahlen.ts';
import { useRuhe } from '../../app/umwelt.ts';
import { Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, pfeil, schreib, strich, type Male, type Zeiger } from '../flaeche.tsx';
import {
  BEZUG,
  FARBEN,
  PUPILLE,
  STREUUNG,
  blick,
  farbsaum,
  fernrohr,
  lesefehler,
  leseunschaerfe,
  mikroskop,
  naheinstellung,
  type Farbe,
  type Geraet,
  type Linse,
  type Sicht,
} from '../modelle/linsen.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import { belag, brief, jupiter, kork, male as maleBild, schiff } from './linsen.bild.ts';

export const text: VersuchsText = {
  aufgaben: {
    lesen: 'Hilf einem sechzigjährigen Auge, den Brief in 35 Zentimetern scharf zu sehen.',
    aufrecht: 'Hole das Schiff mindestens zehnfach heran. Es soll scharf sein und aufrecht stehen.',
    monde: 'Zeige die vier Monde des Jupiter mindestens fünfzehnfach und mit schmalem Farbsaum.',
    staebchen: 'Mach die winzigen Stäbchen im Zahnbelag sichtbar.',
  },
  erklaerung: [
    'Eine gewölbte Linse lenkt Licht zur Mitte, eine hohle lenkt es nach außen. Je stärker die Krümmung, desto näher liegt der Punkt, an dem sich parallele Strahlen treffen. Sein Abstand heißt Brennweite.',
    'Auch das Auge hat eine Linse und stellt sie auf Nähe ein. Mit dem Alter wird sie starr. Mit etwa fünfzig rückt der nächste scharfe Punkt aus der Lesehaltung hinaus, und die Brille übernimmt, was die Linse nicht mehr schafft.',
    'Im Fernrohr wirft die vordere Linse ein kleines Bild ins Rohr, und das Okular ist eine Lupe dafür. Es vergrößert so oft, wie seine Brennweite in die des Objektivs passt. Mit gewölbtem Okular steht das Bild kopf, mit hohlem steht es aufrecht, zeigt dafür weniger vom Himmel.',
    'Glas bricht Blau stärker als Rot. Deshalb haben helle Dinge bunte Ränder. Schwach gekrümmte Linsen mit langer Brennweite mindern das, und so wuchsen Fernrohre im 17. Jahrhundert auf sieben Meter und mehr.',
    'Eine einzige winzige Linse schlägt zwei große. Im zweilinsigen Mikroskop vergrößert das Okular auch die Farbfehler des Objektivs. Leeuwenhoek blieb bei seinen Glasperlen und sah, was anderen verborgen blieb.',
  ],
  vereinfacht:
    'Die Linsen sind unendlich dünn gerechnet und zeichnen auch am Rand sauber. Echte Kugelflächen verzerren zusätzlich, und unterhalb von etwa einem Tausendstel Millimeter setzt die Wellennatur des Lichts eine Grenze. Die Abstände im Strahlengang stimmen, die Höhen sind stark übertrieben. Das Auge ist grob vereinfacht.',
  quellen: [
    'rosen-1956',
    'ilardi-2007',
    'hofstetter-1944',
    'greco-1993',
    'galileo-projekt-fernrohr',
    'cocquyt-2021',
    'lane-2015',
  ],
};

type Art = 'brille' | 'fernrohr' | 'mikroskop';
const GRAD = 180 / Math.PI;
interface Lage {
  art: Art;
  // Brille
  alter: number;
  glas: number;
  abstand: number;
  kurz: boolean;
  // Fernrohr, Zentimeter und Millimeter
  objektiv: number;
  okular: number;
  hohl: boolean;
  auszug: number;
  oeffnung: number;
  ziel: 'schiff' | 'jupiter';
  // Mikroskop
  zwei: boolean;
  perle: number;
  mObjektiv: number;
  mOkular: number;
  grob: number;
  fein: number;
  probe: 'kork' | 'belag';
}
const START: Lage = {
  art: 'fernrohr',
  alter: 62,
  glas: 0,
  abstand: 35,
  kurz: false,
  objektiv: 60,
  okular: 80,
  hohl: false,
  auszug: 52,
  oeffnung: 25,
  ziel: 'schiff',
  zwei: true,
  perle: 3,
  mObjektiv: 12,
  mOkular: 40,
  grob: 10,
  fein: 0,
  probe: 'kork',
};
const ROHR = 0.16;
const rohrVon = (l: Lage) => ({
  objektiv: l.objektiv / 100,
  okular: ((l.hohl ? -1 : 1) * l.okular) / 1000,
  laenge: l.auszug / 100,
  oeffnung: l.oeffnung / 1000,
});
const mikroVon = (l: Lage) => {
  const m = {
    zwei: l.zwei,
    objektiv: (l.zwei ? l.mObjektiv : l.perle) / 1000,
    okular: l.mOkular / 1000,
    rohr: ROHR,
  };
  return { ...m, abstand: m.objektiv * (0.94 + l.grob * 0.003 + l.fein * 0.0001) };
};
const geraet = (l: Lage): Geraet => (l.art === 'mikroskop' ? mikroskop(mikroVon(l)) : fernrohr(rohrVon(l)));

export default function Linsen() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const [l, setL] = useState<Lage>(START);
  const setze = (t: Partial<Lage>): void => setL((a) => ({ ...a, ...t }));
  const zug = useRef(false);
  const sicht = useMemo(() => blick(geraet(l)), [l]);
  const lese = useMemo(() => lesefehler(l.abstand / 100, l.glas, l.alter, l.kurz ? 3 : 0), [l]);
  const v = Math.abs(sicht.gruen.v),
    saum = farbsaum(sicht) * GRAD,
    scharf = sicht.gruen.unschaerfe * GRAD < 0.06;

  // Gelöst ist, was man sieht
  useEffect(() => {
    if (l.art === 'brille' && l.alter >= 60 && Math.abs(l.abstand - 35) < 3 && Math.abs(lese.rest) < 0.2)
      loese('lesen');
    if (l.art === 'fernrohr' && scharf && l.ziel === 'schiff' && sicht.gruen.v >= 10) loese('aufrecht');
    if (l.art === 'fernrohr' && scharf && l.ziel === 'jupiter' && v >= 15 && saum < 0.13) loese('monde');
    if (l.art === 'mikroskop' && scharf && l.probe === 'belag' && v >= 200 && saum < 0.2) loese('staebchen');
  }, [l, lese, loese, saum, scharf, sicht, v]);

  const male = useCallback<Male>((c, b, h, _dt, t) => zeichne(c, b, h, t, l, sicht, lese), [l, lese, sicht]);
  const zeiger = (z: Zeiger, b: number, h: number): void => {
    if (z.art === 'auf' || z.art === 'raus') zug.current = false;
    if (z.art === 'ab') zug.current = z.y > h * 0.56;
    if (!zug.current || (z.art !== 'ab' && z.art !== 'zug')) return;
    if (l.art === 'brille') setze({ abstand: Math.round(ausX(z.x, b)) });
    else if (l.art === 'fernrohr')
      setze({ auszug: klemme(Math.round(((z.x - bankX(b)) / fernMass(b)) * 100 * 2) / 2, 5, 230) });
  };
  const sage = (): { text: string; art: 'gut' | 'schlecht' | null } => {
    if (l.art === 'brille') {
      const A = naheinstellung(l.alter),
        nah = 100 / (A + (l.kurz ? 3 : 0) + l.glas);
      if (Math.abs(lese.rest) < 0.2)
        return {
          text: `Der Brief liegt scharf auf der Netzhaut. ${l.glas ? 'Den fehlenden Teil der Brechung übernimmt die Brille.' : `Die Augenlinse stellt sich von selbst ein, bis hinunter auf ${zahl(Math.round(nah))} Zentimeter.`}`,
          art: 'gut',
        };
      return lese.rest < 0
        ? {
            text: `Das Licht träfe sich erst hinter der Netzhaut. Mit ${l.alter} Jahren reicht die Augenlinse nur noch bis ${nah > 0 && nah < 1000 ? `${zahl(Math.round(nah))} Zentimeter` : 'in die Ferne'} heran.`,
            art: null,
          }
        : {
            text: 'Das Licht trifft sich schon vor der Netzhaut. Das ist zu viel Brechung für diese Entfernung.',
            art: null,
          };
    }
    const kopf = sicht.gruen.v < 0 ? 'kopfstehend' : 'aufrecht';
    if (l.art === 'fernrohr') {
      if (!scharf)
        return {
          text: `Etwa ${zahl(v, 0)}-fach und ${kopf}, aber unscharf. Verschiebe das Okular, bis sein Brennpunkt auf dem des Objektivs liegt.`,
          art: null,
        };
      if (l.ziel === 'jupiter' && v >= 8 && saum >= 0.13)
        return {
          text: `${zahl(v, 0)}-fach und scharf eingestellt, doch der Rand schimmert farbig. Eine längere Brennweite oder eine kleinere Öffnung hilft.`,
          art: null,
        };
      return {
        text: `${zahl(v, 0)}-fach, scharf und ${kopf}. ${l.ziel === 'jupiter' && v >= 12 ? 'Galilei sah 1610, wie diese vier Punkte ihre Plätze wechseln.' : `Das Rohr ist ${zahl(l.auszug / 100, 2)} Meter lang.`}`,
        art: 'gut',
      };
    }
    if (!scharf)
      return { text: 'Unscharf. Taste dich mit dem Abstand heran und stelle dann fein nach.', art: null };
    if (l.probe === 'belag' && v < 200)
      return {
        text: `Scharf, aber mit ${zahl(v, 0)}-facher Vergrößerung sind die Stäbchen noch zu klein.`,
        art: null,
      };
    if (l.probe === 'belag' && saum >= 0.2)
      return {
        text: `${zahl(v, 0)}-fach und scharf eingestellt, aber die Farbsäume zweier Linsen verschlucken alles Feine.`,
        art: null,
      };
    return {
      text:
        l.probe === 'belag'
          ? `${zahl(v, 0)}-fach durch eine einzige Glasperle: Es wimmelt.`
          : `${zahl(v, 0)}-fach. Robert Hooke nannte die kleinen Kammern im Kork 1665 Zellen.`,
      art: 'gut',
    };
  };
  const befund = sage();
  const lebt = l.art === 'mikroskop' && l.probe === 'belag' && !ruhe;
  return (
    <>
      <Tisch>
        <Flaeche
          label={`${{ brille: 'Auge mit Brille', fernrohr: 'Fernrohr', mikroskop: 'Mikroskop' }[l.art]}: oben der Blick, unten der Strahlengang. ${befund.text}`}
          male={male}
          laeuft={lebt}
          onZeiger={zeiger}
          ziehen={l.art !== 'mikroskop'}
          cursor={l.art === 'mikroskop' ? 'default' : 'ew-resize'}
        />
      </Tisch>
      <Griffe>
        {l.art === 'brille' && (
          <>
            <Regler
              label="Brillenglas"
              wert={l.glas}
              min={-4}
              max={4}
              schritt={0.25}
              text={l.glas ? `${l.glas > 0 ? '+' : '−'}${zahl(Math.abs(l.glas), 2)} Dioptrien` : 'keins'}
              onWert={(w) => setze({ glas: w })}
            />
            <Regler
              label="Abstand des Briefs"
              wert={l.abstand}
              min={20}
              max={200}
              text={`${l.abstand} cm`}
              onWert={(w) => setze({ abstand: w })}
            />
          </>
        )}
        {l.art === 'fernrohr' && (
          <Regler
            label="Abstand der Linsen"
            wert={l.auszug}
            min={5}
            max={230}
            schritt={0.5}
            text={`${zahl(l.auszug, 1)} cm`}
            onWert={(w) => setze({ auszug: w })}
          />
        )}
        {l.art === 'mikroskop' && (
          <>
            <Regler
              label="Abstand zur Probe"
              wert={l.grob}
              min={0}
              max={100}
              text={`${zahl(mikroVon(l).abstand * 1000, 2)} mm`}
              onWert={(w) => setze({ grob: w })}
            />
            <Regler
              label="Feintrieb"
              wert={l.fein}
              min={-40}
              max={40}
              text={`${l.fein > 0 ? '+' : ''}${l.fein}`}
              onWert={(w) => setze({ fein: w })}
            />
          </>
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Gerät"
          wert={l.art}
          optionen={[
            { wert: 'brille', name: 'Brille' },
            { wert: 'fernrohr', name: 'Fernrohr' },
            { wert: 'mikroskop', name: 'Mikroskop' },
          ]}
          onWahl={(a) => {
            klang('klick');
            setze({ art: a });
          }}
        />
        <Befund art={befund.art}>{befund.text}</Befund>
        {l.art === 'brille' && (
          <Gruppe titel="Das Auge">
            <Regler
              label="Alter"
              wert={l.alter}
              min={10}
              max={80}
              text={`${l.alter} Jahre`}
              onWert={(w) => setze({ alter: w })}
            />
            <Schalter an={l.kurz} onWechsel={(k) => setze({ kurz: k })}>
              Kurzsichtig
            </Schalter>
          </Gruppe>
        )}
        {l.art === 'fernrohr' && (
          <Gruppe titel="Aufbau">
            <Segmente
              label="Ziel"
              wert={l.ziel}
              optionen={[
                { wert: 'schiff', name: 'Schiff am Horizont' },
                { wert: 'jupiter', name: 'Jupiter' },
              ]}
              onWahl={(z) => setze({ ziel: z })}
            />
            <Regler
              label="Brennweite des Objektivs"
              wert={l.objektiv}
              min={20}
              max={200}
              schritt={5}
              text={`${l.objektiv} cm`}
              onWert={(w) => setze({ objektiv: w })}
            />
            <Regler
              label="Öffnung des Objektivs"
              wert={l.oeffnung}
              min={8}
              max={60}
              text={`${l.oeffnung} mm`}
              onWert={(w) => setze({ oeffnung: w })}
            />
            <Segmente
              label="Form des Okulars"
              wert={l.hohl ? 'hohl' : 'gewoelbt'}
              optionen={[
                { wert: 'gewoelbt', name: 'Okular gewölbt' },
                { wert: 'hohl', name: 'Okular hohl' },
              ]}
              onWahl={(z) => setze({ hohl: z === 'hohl' })}
            />
            <Regler
              label="Brennweite des Okulars"
              wert={l.okular}
              min={25}
              max={150}
              schritt={5}
              text={`${zahl(l.okular / 10, 1)} cm`}
              onWert={(w) => setze({ okular: w })}
            />
          </Gruppe>
        )}
        {l.art === 'mikroskop' && (
          <Gruppe titel="Aufbau">
            <Segmente
              label="Probe"
              wert={l.probe}
              optionen={[
                { wert: 'kork', name: 'Kork' },
                { wert: 'belag', name: 'Zahnbelag' },
              ]}
              onWahl={(z) => setze({ probe: z })}
            />
            <Segmente
              label="Bauart"
              wert={l.zwei ? 'zwei' : 'eine'}
              optionen={[
                { wert: 'zwei', name: 'Zwei Linsen' },
                { wert: 'eine', name: 'Eine Glasperle' },
              ]}
              onWahl={(z) => setze({ zwei: z === 'zwei' })}
            />
            {l.zwei ? (
              <>
                <Regler
                  label="Brennweite des Objektivs"
                  wert={l.mObjektiv}
                  min={4}
                  max={30}
                  text={`${l.mObjektiv} mm`}
                  onWert={(w) => setze({ mObjektiv: w })}
                />
                <Regler
                  label="Brennweite des Okulars"
                  wert={l.mOkular}
                  min={20}
                  max={80}
                  schritt={5}
                  text={`${l.mOkular} mm`}
                  onWert={(w) => setze({ mOkular: w })}
                />
              </>
            ) : (
              <Regler
                label="Brennweite der Perle"
                wert={l.perle}
                min={0.8}
                max={10}
                schritt={0.1}
                text={`${zahl(l.perle, 1)} mm`}
                onWert={(w) => setze({ perle: w })}
              />
            )}
          </Gruppe>
        )}
        {l.art === 'brille' ? (
          <Messwerte>
            <Messwert
              name="Nötige Brechung für diesen Abstand"
              wert={zahl(100 / l.abstand, 1)}
              einheit="dpt"
            />
            <Messwert
              name="Schafft die Augenlinse"
              wert={zahl(naheinstellung(l.alter), 1)}
              einheit="dpt"
              anteil={naheinstellung(l.alter) / 15}
            />
          </Messwerte>
        ) : (
          <Messwerte>
            <Messwert name="Vergrößerung" wert={v < 0.95 ? zahl(v, 1) : zahl(v, 0)} einheit="-fach" />
            <Messwert name="Bild" wert={sicht.gruen.v < 0 ? 'kopfüber' : 'aufrecht'} />
            <Messwert
              name="Unschärfe"
              wert={zahl(sicht.gruen.unschaerfe * GRAD, 2)}
              einheit="°"
              anteil={klemme(sicht.gruen.unschaerfe * GRAD, 0, 1)}
            />
            <Messwert
              name="Farbsaum"
              wert={zahl(Math.max(0, saum), 2)}
              einheit="°"
              anteil={klemme(saum, 0, 1)}
            />
          </Messwerte>
        )}
      </Steuerung>
    </>
  );
}

// ---------------------------------------------------------------- Bild

const bankX = (b: number): number => (b < 560 ? 30 : 70);
/** Bildpunkte je Meter auf der Bank des Fernrohrs */
const fernMass = (b: number): number => (b - bankX(b) - (b < 560 ? 62 : 150)) / 2.3;
/** Der Abstand des Briefs ist gestaucht aufgetragen */
const zuX = (cm: number, b: number): number => {
  const [a, e] = [b * 0.07, b * 0.5];
  return e - ((Math.log(cm) - Math.log(20)) / (Math.log(200) - Math.log(20))) * (e - a);
};
const ausX = (x: number, b: number): number => {
  const [a, e] = [b * 0.07, b * 0.5];
  return klemme(Math.exp(Math.log(20) + ((e - x) / (e - a)) * (Math.log(200) - Math.log(20))), 20, 200);
};
const STRAHL: Record<Farbe, string> = {
  rot: 'rgba(255,84,58,.62)',
  gruen: 'rgba(84,235,110,.55)',
  blau: 'rgba(74,110,255,.72)',
};

function linse(c: CanvasRenderingContext2D, x: number, y: number, h: number, dick: number): void {
  c.beginPath();
  if (dick >= 0) {
    c.moveTo(x, y - h);
    c.quadraticCurveTo(x + dick * 2, y, x, y + h);
    c.quadraticCurveTo(x - dick * 2, y, x, y - h);
  } else {
    const r = -dick * 1.5 + 3;
    c.moveTo(x - r, y - h);
    c.lineTo(x + r, y - h);
    c.quadraticCurveTo(x - r * 0.7, y, x + r, y + h);
    c.lineTo(x - r, y + h);
    c.quadraticCurveTo(x + r * 0.7, y, x - r, y - h);
  }
  c.fillStyle = 'rgba(178,214,216,.34)';
  c.fill();
  c.strokeStyle = '#c9dedd';
  c.lineWidth = 1.5;
  c.stroke();
}
/** Strahl durch die Linsenkette; Orte in Metern, Höhen und Steigungen in Bildpunkten */
function laufbahn(
  kette: Linse[],
  farbe: Farbe,
  x0: number,
  y0: number,
  steigung: number,
  ende: number,
): [number, number][] {
  const p: [number, number][] = [[x0, y0]];
  let x = x0,
    y = y0,
    m = steigung;
  for (const l of kette) {
    y += m * (l.x - x);
    x = l.x;
    p.push([x, y]);
    m -= (y * (1 + STREUUNG[farbe])) / l.f;
  }
  p.push([ende, y + m * (ende - x)]);
  return p;
}
function auge(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x + r, y, r, 0, Math.PI * 2);
  c.fillStyle = TISCH.feld;
  c.fill();
  c.strokeStyle = TISCH.leise;
  c.lineWidth = 1.5;
  c.stroke();
  c.beginPath();
  c.ellipse(x + r * 0.32, y, r * 0.16, r * 0.42, 0, 0, Math.PI * 2);
  c.fillStyle = '#c9dedd';
  c.fill();
}

function zeichne(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  t: number,
  l: Lage,
  sicht: Record<Farbe, Sicht>,
  lese: { rest: number; einstellung: number },
): void {
  const eng = b < 560,
    g = eng ? 11 : 13;
  c.fillStyle = TISCH.grund;
  c.fillRect(0, 0, b, h);
  const by = h * (eng ? 0.8 : 0.79);
  // Blick
  const R = Math.min(h * 0.29, b * 0.34),
    cx = b / 2,
    cy = h * 0.31;
  if (l.art === 'brille') {
    const B = Math.min(b * 0.74, h * 0.92),
      H = h * 0.52,
      jeGrad = B / 16.6,
      u = leseunschaerfe(lese.rest),
      s = { v: 1, rest: 0, unschaerfe: u };
    c.save();
    c.beginPath();
    c.rect(cx - B / 2, cy - H / 2, B, H);
    c.clip();
    maleBild(c, cx, cy, B, H, { rot: s, gruen: s, blau: s }, jeGrad, (GRAD / l.abstand) * 100, brief);
    c.restore();
  } else {
    const feld = l.art === 'fernrohr' ? 4.6 : 3.4,
      ding =
        l.art === 'fernrohr' ? (l.ziel === 'schiff' ? schiff : jupiter) : l.probe === 'kork' ? kork : belag;
    const strahl = Math.min(PUPILLE, l.oeffnung / 1000 / Math.max(1, Math.abs(sicht.gruen.v)));
    c.save();
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.clip();
    maleBild(
      c,
      cx,
      cy,
      R * 2,
      R * 2,
      sicht,
      R / feld,
      l.art === 'fernrohr' ? 1 : (1e-6 / BEZUG) * GRAD,
      ding,
      {
        t,
        blendet: ding === jupiter && sicht.gruen.unschaerfe * GRAD < 0.2,
        proben: l.art === 'mikroskop' ? 16 : 30,
        hell: l.art === 'fernrohr' && l.ziel === 'schiff' ? klemme((strahl / 0.0022) ** 0.7, 0.3, 1) : 1,
      },
    );
    c.restore();
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.strokeStyle = TISCH.hell;
    c.lineWidth = eng ? 2 : 3;
    c.stroke();
  }
  // Achse und Strahlengang
  strich(
    c,
    [
      [bankX(b) - 20, by],
      [b - 12, by],
    ],
    TISCH.linie,
    1,
    [5, 5],
  );
  if (l.art === 'brille') return brillengang(c, b, h, by, l, lese, g, eng);
  const gr = geraet(l),
    kette = gr.linsen,
    letzte = kette[kette.length - 1]!;
  let X: (x: number) => number, hoch: number, x0: number, start: (q: number) => [number, number];
  if (l.art === 'fernrohr') {
    const k = fernMass(b),
      a = bankX(b);
    X = (x) => a + x * k;
    hoch = h * (0.045 + 0.055 * Math.sqrt(l.oeffnung / 60));
    x0 = -0.1;
    start = (q) => [q * hoch, 0];
  } else {
    const weit = l.zwei ? ROHR + 0.032 : (l.perle / 1000) * 2.6,
      k = (b - bankX(b) - (eng ? 50 : 130)) / weit,
      a = bankX(b) + (l.zwei ? 0.032 : (l.perle / 1000) * 1.3) * k;
    X = (x) => a + x * k;
    hoch = h * (l.zwei ? 0.05 : 0.09);
    x0 = gr.ding!;
    start = (q) => [0, (q * hoch) / -gr.ding!];
  }
  const augX = X(letzte.x) + (eng ? 14 : 34),
    ende = letzte.x + (augX + 6 - X(letzte.x)) / (X(1) - X(0));
  // Rohr
  const e2 = laufbahn(kette, 'gruen', x0, ...start(1), ende),
    okH = kette.length > 1 ? klemme(Math.abs(e2[2]![1]) * 1.25, h * 0.028, h * 0.1) : 0;
  if (kette.length > 1) {
    for (const s of [-1, 1])
      strich(
        c,
        [
          [X(0), by + s * (hoch + 5)],
          [X(letzte.x), by + s * Math.max(okH + 5, hoch * 0.6)],
        ],
        TISCH.hell,
        2,
      );
  }
  c.save();
  c.beginPath();
  c.rect(0, h * 0.58, b, h * 0.42);
  c.clip();
  c.globalCompositeOperation = 'lighter';
  c.lineJoin = 'round';
  for (const f of FARBEN) {
    c.strokeStyle = STRAHL[f];
    c.lineWidth = eng ? 1 : 1.4;
    for (const q of [-1, -0.5, 0, 0.5, 1]) {
      const p = laufbahn(kette, f, x0, ...start(q), ende);
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo(X(x), by - y) : c.moveTo(X(x), by - y)));
      c.stroke();
    }
  }
  c.restore();
  // Bild im Rohr
  const f1 = kette[0]!.f,
    bild = gr.ding === null ? f1 : 1 / (1 / f1 + 1 / gr.ding);
  if (kette.length > 1 && bild > 0 && X(bild) < b - 6) {
    const lang = eng ? 13 : 20,
      echt = bild < letzte.x;
    if (echt) pfeil(c, X(bild), by, X(bild), by + lang, TISCH.kreide, 2);
    else
      strich(
        c,
        [
          [X(bild), by],
          [X(bild), by + lang],
        ],
        TISCH.leise,
        2,
        [3, 3],
      );
    schreib(c, echt ? 'Bild im Rohr' : 'Brennpunkt', X(bild), by + lang + g, {
      g,
      mitte: true,
      farbe: TISCH.leise,
    });
  }
  const dicke = (f: number, H: number, bezug: number): number =>
    (Math.sign(f) * klemme(bezug / Math.abs(f), 0.25, 1.5) * H) / 5;
  linse(
    c,
    X(0),
    by,
    l.art === 'mikroskop' && !l.zwei ? hoch * 1.05 : hoch + 3,
    l.art === 'mikroskop' && !l.zwei ? hoch * 1.02 : dicke(f1, hoch + 3, l.art === 'fernrohr' ? 0.5 : 0.01),
  );
  if (kette.length > 1)
    linse(c, X(letzte.x), by, Math.max(okH, h * 0.03), dicke(letzte.f, Math.max(okH, h * 0.03), 0.05));
  auge(c, augX, by, eng ? 11 : 17);
  if (gr.ding !== null) {
    pfeil(c, X(x0), by, X(x0), by - (eng ? 9 : 14), TISCH.kreide, 2);
    schreib(c, 'Probe', X(x0) - (l.zwei ? 6 : 0), by + g * 1.3, {
      g,
      farbe: TISCH.leise,
      mitte: !l.zwei,
      rechts: l.zwei,
    });
  }
  const oben = by - Math.max(hoch, okH) - g * 1.5;
  schreib(c, kette.length > 1 ? 'Objektiv' : 'Glasperle', X(0), oben, {
    g,
    mitte: kette.length < 2 || X(0) > 40,
    farbe: TISCH.leise,
  });
  if (kette.length > 1) schreib(c, 'Okular', X(letzte.x), oben, { g, mitte: true, farbe: TISCH.leise });
}

function brillengang(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  by: number,
  l: Lage,
  lese: { rest: number; einstellung: number },
  g: number,
  eng: boolean,
): void {
  const R = h * (eng ? 0.13 : 0.14),
    ax = b * 0.72,
    netz = ax + R * 0.97,
    hornhaut = ax - R,
    linsX = ax - R * 0.62,
    glasX = hornhaut - R * 0.75,
    papier = zuX(l.abstand, b);
  const d = l.abstand / 100,
    dp = glasX - papier;
  // Schnitt durchs Auge
  c.beginPath();
  c.arc(ax, by, R, 0, Math.PI * 2);
  c.fillStyle = '#232a30';
  c.fill();
  c.strokeStyle = '#cfd3cd';
  c.lineWidth = eng ? 2.5 : 4;
  c.stroke();
  c.beginPath();
  c.arc(ax, by, R * 0.96, -1.15, 1.15);
  c.strokeStyle = '#c56b52';
  c.lineWidth = eng ? 2.5 : 4;
  c.stroke();
  c.beginPath();
  c.arc(hornhaut + R * 0.42, by, R * 0.52, Math.PI * 0.68, Math.PI * 1.32);
  c.strokeStyle = '#cfd3cd';
  c.lineWidth = 2;
  c.stroke();
  // Strahlen: vom Papier zum Glas, zur Hornhaut, zum Brennpunkt
  const s = klemme(-lese.rest * R * 0.17, -R * 0.75, R * 0.62),
    fokus = netz + s;
  c.save();
  for (const q of [-1, -0.5, 0, 0.5, 1]) {
    const yh = q * R * 0.36,
      yg = yh / Math.max(0.35, 1 + ((1 - l.glas * d) / dp) * (linsX - glasX));
    strich(
      c,
      [
        [papier, by],
        [glasX, by - yg],
        [linsX, by - yh],
      ],
      'rgba(228,232,229,.75)',
      1.4,
    );
    const trifft =
      fokus > netz ? yh * (1 - (netz - linsX) / (fokus - linsX)) : (yh * (fokus - netz)) / (fokus - linsX);
    if (fokus > netz) {
      strich(
        c,
        [
          [linsX, by - yh],
          [netz, by - trifft],
        ],
        'rgba(228,232,229,.75)',
        1.4,
      );
      if (lese.rest < -0.15)
        strich(
          c,
          [
            [netz, by - trifft],
            [fokus, by],
          ],
          TISCH.leise,
          1,
          [3, 4],
        );
    } else
      strich(
        c,
        [
          [linsX, by - yh],
          [fokus, by],
          [netz, by - trifft],
        ],
        'rgba(228,232,229,.75)',
        1.4,
      );
  }
  c.restore();
  // Augenlinse wölbt sich beim Einstellen
  c.beginPath();
  c.ellipse(linsX, by, R * (0.11 + 0.1 * klemme(lese.einstellung / 6, 0, 1)), R * 0.4, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(178,214,216,.4)';
  c.fill();
  c.strokeStyle = '#c9dedd';
  c.lineWidth = 1.5;
  c.stroke();
  if (l.glas) linse(c, glasX, by, R * 0.55, (l.glas / 4) * R * 0.17 + Math.sign(l.glas) * 2);
  // Papier
  c.fillStyle = '#ece5d2';
  c.fillRect(papier - 5, by - R * 0.55, 5, R * 1.1);
  const unten = by + R + g * 0.4;
  schreib(c, `Brief, ${l.abstand} cm`, papier, by - R * 0.55 - g, {
    g,
    farbe: TISCH.kreide,
    mitte: papier > 70,
  });
  if (l.glas) schreib(c, 'Brille', glasX, by + R * 0.55 + g * 1.1, { g, mitte: true, farbe: TISCH.leise });
  if (!eng) {
    schreib(c, 'Augenlinse', linsX, unten + g * 0.6, { g, mitte: true, farbe: TISCH.leise });
    schreib(c, 'Netzhaut', netz + 10, by + R * 0.62, { g, farbe: TISCH.leise });
  }
}
