import { useCallback, useMemo, useState, type KeyboardEvent } from 'react';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { Knopf, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, scheibe, schreib, strich, type Male, type Zeiger } from '../flaeche.tsx';
import {
  INNEN,
  OHM,
  SPALTEN,
  VOLT,
  ZEILEN,
  kanten,
  lampen,
  loeseNetz,
  untersuche,
  type Bauteil,
  type Brett,
  type Teil,
} from '../modelle/stromkreis.ts';
import {
  Befund,
  Griffe,
  Gruppe,
  Messwert,
  Messwerte,
  Reihe,
  Steuerung,
  Tisch,
  useLabor,
} from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';

export const text: VersuchsText = {
  aufgaben: {
    licht: 'Bring eine Lampe zum Leuchten.',
    reihe: 'Schalte zwei Lampen hintereinander und vergleiche ihr Licht mit dem einer einzelnen.',
    neben: 'Schalte zwei Lampen so, dass beide mit voller Kraft leuchten.',
    schalter: 'Baue einen Schalter ein, der nur eine der beiden Lampen löscht.',
  },
  erklaerung: [
    'Strom fließt nur im Kreis. Fehlt irgendwo ein Stück Draht, steht er überall still, auch vor der Lücke.',
    'Hintereinander müssen alle Lampen denselben Strom teilen. Zwei Lampen bieten doppelten Widerstand, also fließt nur halb so viel, und jede leuchtet mit etwa einem Viertel der Kraft. Fällt eine aus, erlöschen beide.',
    'Nebeneinander bekommt jede Lampe die volle Spannung und holt sich ihren eigenen Strom. So ist jede Wohnung verdrahtet. Die Batterie muss dafür doppelt so viel liefern.',
    'Verbindet ein Draht beide Pole direkt, bremst nichts mehr den Strom. Dieser Kurzschluss kann Leitungen zum Glühen bringen. Sicherungen trennen den Kreis, bevor das passiert.',
  ],
  vereinfacht:
    'Die Lampen haben hier einen festen Widerstand von 15 Ohm. Ein echter Glühfaden leitet kalt etwa zehnmal besser als heiß. Die Punkte zeigen die technische Stromrichtung von Plus nach Minus, die Elektronen wandern umgekehrt und viel langsamer.',
  quellen: ['volta-1800', 'hughes-1983', 'shannon-1938'],
};

type Werkzeug = Bauteil | 'hand' | 'weg';
const NAMEN: Record<Bauteil, string> = {
  draht: 'Draht',
  batterie: 'Batterie',
  lampe: 'Lampe',
  widerstand: 'Widerstand',
  schalter: 'Schalter',
};
const WERKZEUGE: { wert: Werkzeug; name: string }[] = [
  { wert: 'draht', name: 'Draht' },
  { wert: 'lampe', name: 'Lampe' },
  { wert: 'schalter', name: 'Schalter' },
  { wert: 'widerstand', name: 'Widerstand' },
  { wert: 'batterie', name: 'Batterie' },
  { wert: 'hand', name: 'Schalten, messen' },
  { wert: 'weg', name: 'Entfernen' },
];
const ANFANG: Brett = { '0,1,s': { art: 'batterie' }, '0,1,w': { art: 'draht' }, '1,1,w': { art: 'draht' } };
const alle = kanten();

function lageVon(b: number, h: number): { x0: number; y0: number; z: number } {
  const z = Math.min((b - 48) / (SPALTEN - 1), (h - 56) / (ZEILEN - 1), 150);
  return { z, x0: (b - z * (SPALTEN - 1)) / 2, y0: (h - z * (ZEILEN - 1)) / 2 };
}
const ort = (k: string): [number, number, boolean] => {
  const [x, y, r] = k.split(',');
  return [+x!, +y!, r === 'w'];
};

/** Bauteil waagerecht von (0,0) bis (z,0) */
function teilBild(c: CanvasRenderingContext2D, t: Teil, z: number, hell: number, heiss: number): void {
  const m = z / 2,
    k = z / 110;
  const draht = (a: number, b: number): void =>
    strich(
      c,
      [
        [a, 0],
        [b, 0],
      ],
      heiss > 0 ? `color-mix(in oklab, #c98a63, #ffd9a8 ${Math.round(heiss * 100)}%)` : '#c98a63',
      5 * k,
    );
  if (t.art === 'draht') return draht(0, z);
  if (t.art === 'batterie') {
    draht(0, m - 36 * k);
    draht(m + 36 * k, z);
    c.fillStyle = '#101417';
    c.fillRect(m - 34 * k, -15 * k, 68 * k, 30 * k);
    c.fillStyle = '#c98a63';
    c.fillRect(t.um ? m + 12 * k : m - 34 * k, -15 * k, 22 * k, 30 * k);
    c.fillStyle = '#c4cac6';
    c.fillRect(t.um ? m + 34 * k : m - 39 * k, -7 * k, 5 * k, 14 * k);
    const p = t.um ? m + 23 * k : m - 23 * k,
      n = t.um ? m - 20 * k : m + 20 * k;
    c.fillStyle = '#101417';
    c.fillRect(p - 6 * k, -1.2 * k, 12 * k, 2.4 * k);
    c.fillRect(p - 1.2 * k, -6 * k, 2.4 * k, 12 * k);
    c.fillStyle = '#e4e8e5';
    c.fillRect(n - 1.2 * k, -6 * k, 2.4 * k, 12 * k);
    return;
  }
  if (t.art === 'widerstand') {
    draht(0, m - 24 * k);
    draht(m + 24 * k, z);
    c.fillStyle = '#d8d2c2';
    c.beginPath();
    c.roundRect(m - 25 * k, -9 * k, 50 * k, 18 * k, 7 * k);
    c.fill();
    c.fillStyle = '#4c5358';
    for (const q of [-13, -5, 3]) c.fillRect(m + q * k, -9 * k, 4 * k, 18 * k);
    c.fillStyle = '#8c6a34';
    c.fillRect(m + 14 * k, -9 * k, 4 * k, 18 * k);
    return;
  }
  if (t.art === 'schalter') {
    draht(0, m - 22 * k);
    draht(m + 22 * k, z);
    scheibe(c, m - 22 * k, 0, 6 * k, '#cda356');
    scheibe(c, m + 22 * k, 0, 6 * k, '#cda356');
    const w = t.zu ? 0 : -0.62;
    c.save();
    c.translate(m - 22 * k, 0);
    c.rotate(w);
    strich(
      c,
      [
        [0, 0],
        [46 * k, 0],
      ],
      '#e2b878',
      5 * k,
    );
    c.fillStyle = '#101417';
    c.fillRect(24 * k, -12 * k, 12 * k, 12 * k);
    c.restore();
    return;
  }
  // Lampe
  draht(0, m - 20 * k);
  draht(m + 20 * k, z);
  if (hell > 0.01) {
    const r = (34 + 46 * Math.sqrt(Math.min(1.4, hell))) * k;
    const g = c.createRadialGradient(m, 0, 6 * k, m, 0, r);
    g.addColorStop(0, `rgba(255,224,170,${0.25 + 0.6 * Math.min(1, hell)})`);
    g.addColorStop(1, 'rgba(255,196,120,0)');
    c.fillStyle = g;
    c.fillRect(m - r, -r, 2 * r, 2 * r);
  }
  scheibe(
    c,
    m,
    0,
    21 * k,
    hell > 0.01 ? `rgba(255,236,200,${0.2 + 0.7 * Math.min(1, hell)})` : '#2f3940',
    '#aeb8b8',
    2,
  );
  c.beginPath();
  c.moveTo(m - 20 * k, 0);
  c.lineTo(m - 9 * k, 0);
  for (let i = 0; i <= 24; i++)
    c.lineTo(m - 9 * k + (i / 24) * 18 * k, Math.sin((i / 24) * Math.PI * 6) * 5 * k);
  c.lineTo(m + 20 * k, 0);
  c.strokeStyle =
    hell > 0.01 ? `hsl(${28 + 18 * Math.min(1, hell)} 100% ${55 + 38 * Math.min(1, hell)}%)` : '#7b8388';
  c.lineWidth = 2.2 * k;
  c.stroke();
}

export default function Stromkreis() {
  const { loese } = useLabor();
  const [brett, setBrett] = useState<Brett>(ANFANG);
  const [zug, setZug] = useState<Werkzeug>('draht');
  const [wahl, setWahl] = useState<string | null>(null);
  const [tasten, setTasten] = useState(false);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Wähle ein Bauteil und tippe zwischen zwei Stifte. Der Kreis muss zur Batterie zurückführen.',
  });
  const netz = useMemo(() => loeseNetz(brett), [brett]);
  const hell = useMemo(() => lampen(brett, netz), [brett, netz]);
  const farbe = epochenfarbe('strom').flint;

  const aendere = useCallback(
    (neu: Brett): void => {
      setBrett(neu);
      const e = loeseNetz(neu),
        u = untersuche(neu),
        l = Object.values(lampen(neu, e));
      if (e.kurzschluss) {
        klang('zisch');
        setBefund({
          text: `Kurzschluss! Durch die Batterie fließen ${zahl(e.batteriestrom, 1)} Ampere, mehr als das Dreißigfache einer Lampe. Nimm den Draht weg, der die Pole direkt verbindet.`,
          art: 'schlecht',
        });
        return;
      }
      if (u.leuchtet) loese('licht');
      if (u.reihe) loese('reihe');
      if (u.neben) loese('neben');
      if (u.schalter) loese('schalter');
      if (u.schalter)
        setBefund({
          text: 'Der Schalter sitzt im Zweig einer Lampe. Er trennt nur sie, die andere behält ihren eigenen Weg zur Batterie.',
          art: 'gut',
        });
      else if (u.neben)
        setBefund({
          text: `Beide leuchten voll. Jede hat ihren eigenen Weg zur Batterie, und die liefert jetzt ${zahl(e.batteriestrom, 2)} Ampere.`,
          art: 'gut',
        });
      else if (u.reihe)
        setBefund({
          text: 'Zwei Lampen auf einem Weg: Jede hat nur rund ein Viertel der Leistung. Nimm eine heraus, und die andere geht auch aus.',
          art: 'gut',
        });
      else if (u.leuchtet)
        setBefund({
          text:
            u.leuchtet === 1
              ? 'Der Kreis ist geschlossen, die Lampe leuchtet.'
              : `${u.leuchtet} Lampen leuchten.`,
          art: 'gut',
        });
      else if (l.length)
        setBefund({
          text: 'Noch fließt kein Strom durch die Lampe. Verfolge den Weg vom Pluspol bis zum Minuspol und suche die Lücke.',
        });
      else setBefund({ text: 'Setze eine Lampe in den Weg des Stroms.' });
    },
    [loese],
  );
  const tippe = (k: string, w: Werkzeug = zug): void => {
    const da = brett[k];
    setWahl(k);
    if (w === 'weg' || (da && da.art === w && w !== 'schalter' && w !== 'batterie')) {
      if (!da) return;
      klang('klick');
      const { [k]: _, ...rest } = brett;
      return aendere(rest);
    }
    if (da && (w === 'hand' || da.art === w)) {
      if (da.art === 'schalter') {
        klang('schalter');
        return aendere({ ...brett, [k]: { ...da, zu: !da.zu } });
      }
      if (da.art === 'batterie' && w === 'batterie') {
        klang('klick');
        return aendere({ ...brett, [k]: { ...da, um: !da.um } });
      }
      return;
    }
    if (w === 'hand') return;
    klang('klick');
    aendere({ ...brett, [k]: { art: w, ...(w === 'schalter' ? { zu: true } : {}) } });
  };
  const naechste = (x: number, y: number, b: number, h: number): string | null => {
    const { x0, y0, z } = lageVon(b, h);
    let best: string | null = null,
      d = 0.36 * z;
    for (const k of alle) {
      const [i, j, w] = ort(k);
      const mx = x0 + (i + (w ? 0.5 : 0)) * z,
        my = y0 + (j + (w ? 0 : 0.5)) * z;
      const q = w
        ? Math.max(Math.abs(x - mx) - z * 0.22, 0) + Math.abs(y - my)
        : Math.max(Math.abs(y - my) - z * 0.22, 0) + Math.abs(x - mx);
      if (q < d) [best, d] = [k, q];
    }
    return best;
  };
  const [ueber, setUeber] = useState<string | null>(null);
  const zeiger = (p: Zeiger, b: number, h: number): void => {
    if (p.art === 'raus') return setUeber(null);
    const k = naechste(p.x, p.y, b, h);
    if (p.art === 'schwebt') return setUeber(p.maus ? k : null);
    if (p.art === 'ab') setTasten(false);
    if (p.art === 'ab' && k) tippe(k);
  };
  const taste = (e: KeyboardEvent): void => {
    const nr = Number(e.key);
    if (nr >= 1 && nr <= WERKZEUGE.length) return setZug(WERKZEUGE[nr - 1]!.wert);
    const jetzt = wahl ?? '0,0,w';
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setTasten(true);
      return tippe(jetzt);
    }
    if (e.key === 'Delete' || e.key === 'Backspace') return tippe(jetzt, 'weg');
    const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!r) return;
    e.preventDefault();
    setTasten(true);
    const m = (k: string): [number, number] => {
      const [i, j, w] = ort(k);
      return [i + (w ? 0.5 : 0), j + (w ? 0 : 0.5)];
    };
    const [x, y] = m(jetzt);
    let best: string | null = null,
      d = Infinity;
    for (const k of alle) {
      const [a, b] = m(k),
        dx = a - x,
        dy = b - y,
        vor = dx * r[0]! + dy * r[1]!;
      if (vor < 0.4) continue;
      const q = vor + 2.2 * Math.abs(dx * r[1]! + dy * r[0]!);
      if (q < d) [best, d] = [k, q];
    }
    if (best) setWahl(best);
  };

  const male: Male = (c, b, h, _dt, t) => {
    const { x0, y0, z } = lageVon(b, h);
    const r = Math.min(30, z * 0.32);
    c.fillStyle = TISCH.feld;
    c.beginPath();
    c.roundRect(x0 - r, y0 - r, z * (SPALTEN - 1) + 2 * r, z * (ZEILEN - 1) + 2 * r, 10);
    c.fill();
    for (const k of alle) {
      const [i, j, w] = ort(k);
      const markiert = k === ueber || (tasten && k === wahl);
      if (!brett[k] && markiert) {
        c.globalAlpha = 0.5;
        strich(
          c,
          w
            ? [
                [x0 + (i + 0.16) * z, y0 + j * z],
                [x0 + (i + 0.84) * z, y0 + j * z],
              ]
            : [
                [x0 + i * z, y0 + (j + 0.16) * z],
                [x0 + i * z, y0 + (j + 0.84) * z],
              ],
          TISCH.kreide,
          3,
          [6, 7],
        );
        c.globalAlpha = 1;
      }
    }
    const heiss = netz.kurzschluss ? 0.5 + 0.5 * Math.sin(t * 14) : 0;
    for (const [k, e] of Object.entries(brett)) {
      const [i, j, w] = ort(k);
      c.save();
      c.translate(x0 + i * z, y0 + j * z);
      if (!w) c.rotate(Math.PI / 2);
      teilBild(c, e, z, hell[k] ?? 0, Math.abs(netz.strom[k] ?? 0) > 3 ? heiss : 0);
      if (k === wahl || k === ueber) {
        c.strokeStyle = TISCH.kreide;
        c.lineWidth = 1.5;
        c.setLineDash([4, 4]);
        c.strokeRect(z * 0.12, -z * 0.25, z * 0.76, z * 0.5);
        c.setLineDash([]);
      }
      c.restore();
    }
    // Strom als wandernde Punkte; Abstand fest, Tempo nach Stromstärke
    c.fillStyle = farbe;
    for (const [k, i0] of Object.entries(netz.strom)) {
      if (!i0) continue;
      const [i, j, w] = ort(k),
        n = 4,
        v = Math.sign(i0) * Math.min(2.4, Math.abs(i0) * 3.4);
      for (let q = 0; q < n; q++) {
        const f = ((((q + t * v) / n) % 1) + 1) % 1;
        if (brett[k]!.art !== 'draht' && f > 0.27 && f < 0.73) continue;
        c.beginPath();
        c.arc(x0 + (i + (w ? f : 0)) * z, y0 + (j + (w ? 0 : f)) * z, Math.max(3, z * 0.036), 0, 7);
        c.fill();
      }
    }
    for (let y = 0; y < ZEILEN; y++)
      for (let x = 0; x < SPALTEN; x++) {
        scheibe(c, x0 + x * z, y0 + y * z, Math.max(4, z * 0.055), '#8b9599', '#12171b', 1.5);
      }
    if (netz.kurzschluss)
      schreib(c, 'Kurzschluss', b / 2, Math.max(16, y0 - r - 14), {
        g: 16,
        mitte: true,
        fett: 640,
        farbe: TISCH.weiss,
        basis: 'middle',
      });
  };
  const gewaehlt = wahl ? brett[wahl] : undefined;
  const u = wahl ? Math.abs(netz.spannung[wahl] ?? 0) : 0,
    i = wahl ? Math.abs(netz.strom[wahl] ?? 0) : 0;
  const teile = Object.entries(brett).filter(([, t]) => t.art !== 'draht');
  const beschreibung = `Steckbrett mit ${teile.map(([k, t]) => `${NAMEN[t.art]}${t.art === 'lampe' ? ((hell[k] ?? 0) > 0.02 ? ' leuchtet' : ' dunkel') : t.art === 'schalter' ? (t.zu ? ' geschlossen' : ' offen') : ''}`).join(', ') || 'nur Drähten'}.`;
  return (
    <>
      <Tisch>
        <Flaeche
          label={`${beschreibung} Pfeiltasten wählen einen Platz, Eingabe setzt das Bauteil.`}
          male={male}
          laeuft={netz.batteriestrom > 0.001}
          onZeiger={zeiger}
          cursor={ueber ? 'pointer' : 'default'}
          tabIndex={0}
          onKeyDown={taste}
        />
      </Tisch>
      <Griffe>
        <Segmente label="Bauteil" wert={zug} optionen={WERKZEUGE} onWahl={setZug} />
        <Knopf
          klein
          icon="neustart"
          onClick={() => {
            setBrett({ '0,1,s': { art: 'batterie' } });
            setWahl(null);
            setBefund({ text: 'Abgeräumt. Nur die Batterie steht noch da.' });
          }}
        >
          Abräumen
        </Knopf>
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Messwerte>
          <Messwert
            name="Strom aus der Batterie"
            wert={zahl(netz.batteriestrom, 2)}
            einheit="A"
            warnung={netz.kurzschluss}
          />
          <Messwert
            name="Leistung"
            wert={zahl(netz.batteriestrom * (VOLT - INNEN * netz.batteriestrom), 2)}
            einheit="W"
          />
        </Messwerte>
        <Gruppe titel={gewaehlt ? NAMEN[gewaehlt.art] : 'Messen'}>
          {gewaehlt && wahl ? (
            <>
              <Messwerte>
                <Messwert name="Spannung" wert={zahl(u, 2)} einheit="V" />
                <Messwert name="Strom" wert={zahl(i, 2)} einheit="A" />
                {gewaehlt.art === 'lampe' && (
                  <Messwert
                    name="Helligkeit"
                    wert={zahl(Math.round((hell[wahl] ?? 0) * 100))}
                    einheit="%"
                    anteil={hell[wahl] ?? 0}
                  />
                )}
                {(gewaehlt.art === 'lampe' || gewaehlt.art === 'widerstand') && (
                  <Messwert name="Widerstand" wert={OHM[gewaehlt.art]} einheit="Ω" />
                )}
              </Messwerte>
              {gewaehlt.art === 'schalter' && (
                <Reihe>
                  <Knopf klein onClick={() => tippe(wahl, 'hand')}>
                    {gewaehlt.zu ? 'Schalter öffnen' : 'Schalter schließen'}
                  </Knopf>
                </Reihe>
              )}
            </>
          ) : (
            <p className="lese">Tippe auf ein eingebautes Teil, um Spannung und Strom abzulesen.</p>
          )}
        </Gruppe>
      </Steuerung>
    </>
  );
}
