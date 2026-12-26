import { useEffect, useRef, useState } from 'react';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { sanft } from '../../three/buehne.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, scheibe, schreib, strich, type Male } from '../flaeche.tsx';
import {
  BEFEHLE,
  PROGRAMME,
  ZELLEN,
  klartext,
  kodiere,
  nimmtMal,
  schritt,
  starte,
  zaehltAb,
  zeit4004,
  zerlege,
  type Maschine,
  type Ort,
  type ProgrammId,
} from '../modelle/prozessor.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './prozessor.module.css';

export const text: VersuchsText = {
  aufgaben: {
    lauf: 'Lass das erste Programm laufen und sieh zu, wie es zwei Zahlen addiert.',
    zaehler: 'Schreibe ein Programm, das 5, 4, 3, 2, 1 ausgibt und dann anhält.',
    malnehmen: 'Lass den Prozessor 6 mal 7 rechnen, obwohl er nur addieren und abziehen kann.',
  },
  erklaerung: [
    'Ein Prozessor kennt nur wenige einfache Handgriffe: eine Zahl holen, addieren, ablegen, an eine andere Stelle springen. Er wiederholt immer denselben Dreischritt aus Holen, Deuten und Tun.',
    'Programm und Daten liegen im selben Speicher und sind beide nur Zahlen. 30 kann die Zahl dreißig sein oder der Befehl LADE 14, je nachdem, ob der Zähler darauf zeigt. Deshalb kann ein Computer Programme laden, kopieren und sogar umschreiben.',
    'Der bedingte Sprung macht den Unterschied zur Rechenmaschine. Mit ihm kann ein Programm Schritte wiederholen und auf Ergebnisse reagieren. Malnehmen ist dann nur noch wiederholtes Addieren.',
    'Der Intel 4004 von 1971 schaffte gut neunzigtausend solcher Befehle in der Sekunde. Ein Handy schafft heute viele Milliarden, der Dreischritt ist geblieben.',
  ],
  vereinfacht:
    'Dieser Prozessor hat 16 Speicherzellen und acht Befehle. Echte haben zusätzlich Dutzende Register, holen Befehle auf Vorrat und führen viele davon gleichzeitig aus.',
  quellen: ['von-neumann-1945', 'faggin-1996', 'haigh-2021'],
};

const farbeVon = (): string => epochenfarbe('netz').flint;

export default function Prozessor() {
  const { loese } = useLabor();
  const [programm, setProgramm] = useState<number[]>([...PROGRAMME.addieren.zellen]);
  const [vorlage, setVorlage] = useState<ProgrammId | 'eigenes'>('addieren');
  const [m, setM] = useState<Maschine>(() => starte([...PROGRAMME.addieren.zellen]));
  const [laeuft, setLaeuft] = useState(false);
  const [takt, setTakt] = useState(3);
  const [alsZahl, setAlsZahl] = useState(false);
  const weg = useRef(1),
    letzter = useRef<Maschine>(m);

  const zurueck = (p = programm): void => {
    setLaeuft(false);
    setM(starte(p));
    weg.current = 1;
  };
  const weiter = (): void => {
    weg.current = 0;
    setM((x) => schritt(x));
  };
  useEffect(() => {
    if (!laeuft || m.halt) return;
    const t = setTimeout(weiter, 1000 / takt);
    return () => clearTimeout(t);
  }, [laeuft, m, takt]);
  useEffect(() => {
    if (m === letzter.current) return;
    const neu = m.aus.length > letzter.current.aus.length;
    letzter.current = m;
    if (neu) klang('tick');
    if (m.halt) {
      setLaeuft(false);
      if (m.aus.length && !m.speicher.some((w) => w > 127)) loese('lauf');
      if (zaehltAb(m)) loese('zaehler');
      if (nimmtMal(m, programm)) loese('malnehmen');
    }
  }, [m, loese, programm]);

  const setze = (i: number, w: number): void => {
    const p = programm.map((x, k) => (k === i ? Math.max(0, Math.min(255, w || 0)) : x));
    setProgramm(p);
    setVorlage('eigenes');
    zurueck(p);
  };
  const male: Male = (c, b, h, dt) => {
    weg.current = Math.min(1, weg.current + dt * Math.max(1.6, takt * 1.15));
    const farbe = farbeVon(),
      hoch = h < 380;
    const zh = Math.min(54, (h - 40) / 8),
      zw = Math.min(190, b * 0.235),
      mx = Math.max(14, b * 0.035),
      my = (h - zh * 8) / 2;
    const zelle = (i: number): [number, number] => [mx + (i >> 3) * (zw + 8), my + (i & 7) * zh];
    const rx = mx + 2 * zw + 8 + Math.max(40, b * 0.08),
      rb = b - rx - mx,
      kb = Math.min(rb, 330),
      kx = rx + (rb - kb) / 2;
    const kh = Math.min(72, h / 6.6),
      abst = (h - 36 - kh * 4) / 3.4;
    const orte: Record<string, [number, number]> = {};
    const kaesten: [Ort, string, string][] = [
      ['zaehler', 'Zähler', String(m.zaehler)],
      ['befehl', 'Befehl', m.letzte ? klartext(m.befehl) : '–'],
      ['akku', 'Akku', String(m.akku)],
      ['ausgabe', 'Ausgabe', m.aus.slice(-6).join(' ') || '–'],
    ];
    const dy = (i: number): number =>
      18 + i * (kh + Math.min(abst, 34)) + (h - 36 - 4 * kh - 3 * Math.min(abst, 34)) / 2;
    kaesten.forEach(([o], i) => (orte[o] = [kx, dy(i) + kh / 2]));
    orte.rechenwerk = [kx, dy(2) + kh / 2];
    const ortVon = (o: Ort): [number, number] =>
      o[0] === 's' ? [zelle(+o.slice(1))[0] + zw, zelle(+o.slice(1))[1] + zh / 2] : orte[o]!;
    const L = m.letzte,
      aktiv = new Set<string>(L ? [L.von, L.nach] : []);
    // Leitung zwischen Speicher und Prozessor
    const bus = rx - (rx - (mx + 2 * zw + 8)) / 2;
    strich(
      c,
      [
        [bus, my],
        [bus, my + zh * 8],
      ],
      TISCH.linie,
      6,
    );
    for (const [o] of kaesten)
      if (o !== 'ausgabe')
        strich(
          c,
          [
            [bus, orte[o]![1]],
            [kx, orte[o]![1]],
          ],
          TISCH.linie,
          6,
        );
    const pfad = (): [number, number][] => {
      const a = ortVon(L!.von),
        z = ortVon(L!.nach);
      const p: [number, number][] =
        L!.von[0] === 's' || L!.nach[0] === 's'
          ? [a, [bus, a[1]], [bus, z[1]], z]
          : [
              [kx + kb * 0.5, a[1]],
              [kx + kb * 0.5, z[1]],
            ];
      return p;
    };
    if (L && L.von !== L.nach) strich(c, pfad(), farbe, 6);
    for (let i = 0; i < ZELLEN; i++) {
      const [x, y] = zelle(i),
        hier = i === m.zaehler && !m.halt,
        w = m.speicher[i]!,
        an = aktiv.has(`s${i}`);
      c.fillStyle = an ? TISCH.feld2 : TISCH.feld;
      c.fillRect(x, y + 2, zw, zh - 4);
      if (hier) {
        c.fillStyle = farbe;
        c.fillRect(x, y + 2, 5, zh - 4);
      }
      if (an) {
        c.strokeStyle = farbe;
        c.lineWidth = 2;
        c.strokeRect(x + 1, y + 3, zw - 2, zh - 6);
      }
      schreib(c, String(i), x + 11, y + zh / 2, { g: hoch ? 11 : 12, basis: 'middle', farbe: TISCH.leise });
      const kurz = alsZahl || (w < 16 && !istBefehl(programm, i)) || w > 127 ? String(w) : klartext(w);
      schreib(c, kurz, x + (hoch ? 28 : 36), y + zh / 2, {
        g: hoch ? (kurz.length > 8 ? 9.5 : 12) : kurz.length > 10 ? 13 : 15,
        fett: 600,
        basis: 'middle',
        farbe: TISCH.kreide,
      });
    }
    kaesten.forEach(([o, name, wert], i) => {
      const y = dy(i),
        an = aktiv.has(o) || (o === 'akku' && aktiv.has('rechenwerk'));
      c.fillStyle = an ? TISCH.feld2 : TISCH.feld;
      c.fillRect(kx, y, kb, kh);
      if (an) {
        c.strokeStyle = farbe;
        c.lineWidth = 2;
        c.strokeRect(kx + 1, y + 1, kb - 2, kh - 2);
      }
      // Auf einem flachen Tisch stehen Name und Wert in einer Zeile
      const flach = kh < 40,
        mitte = y + kh / 2;
      schreib(c, name, kx + 12, flach ? mitte : y + (hoch ? 13 : 17), {
        g: hoch ? 10.5 : 12,
        basis: 'middle',
        farbe: TISCH.leise,
      });
      schreib(c, wert, flach ? kx + kb - 10 : kx + 12, flach ? mitte : y + kh * 0.68, {
        g: hoch ? 14 : 20,
        fett: 680,
        basis: 'middle',
        rechts: flach,
        farbe: TISCH.kreide,
      });
    });
    if (L && L.von !== L.nach && weg.current < 1) {
      const p = pfad(),
        len = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i]![0], q[1] - p[i]![1]));
      let r = sanft(weg.current) * len.reduce((x, y) => x + y, 0),
        i = 0;
      while (i < len.length - 1 && r > len[i]!) r -= len[i++]!;
      const f = len[i] ? r / len[i]! : 1,
        x = p[i]![0] + (p[i + 1]![0] - p[i]![0]) * f,
        y = p[i]![1] + (p[i + 1]![1] - p[i]![1]) * f;
      scheibe(c, x, y, hoch ? 13 : 18, farbe);
      schreib(c, String(L.wert), x, y + 1, {
        g: hoch ? 11 : 14,
        fett: 700,
        mitte: true,
        basis: 'middle',
        farbe: TISCH.grund,
      });
    }
  };
  const phase = m.phase === 'holen' ? 'Tun' : m.phase === 'deuten' ? 'Holen' : 'Deuten';
  return (
    <>
      <Tisch>
        <Flaeche
          label={`Prozessor mit 16 Speicherzellen. Zähler ${m.zaehler}, Akku ${m.akku}, Ausgabe ${m.aus.join(', ') || 'leer'}.`}
          male={male}
          laeuft={laeuft || weg.current < 1}
        />
      </Tisch>
      <Griffe>
        <Knopf
          art="haupt"
          onClick={() => {
            if (m.halt) {
              setM(starte(programm));
              setLaeuft(true);
            } else setLaeuft(!laeuft);
          }}
        >
          {laeuft ? 'Anhalten' : m.halt ? 'Noch einmal' : 'Laufen lassen'}
        </Knopf>
        <Knopf disabled={laeuft || m.halt} onClick={weiter}>
          Ein Schritt
        </Knopf>
        <Knopf icon="neustart" onClick={() => zurueck()}>
          Zurücksetzen
        </Knopf>
        <Regler
          label="Takt"
          wert={takt}
          min={1}
          max={40}
          text={`${takt === 1 ? 'ein Schritt' : `${takt} Schritte`} je Sekunde`}
          onWert={setTakt}
        />
      </Griffe>
      <Steuerung>
        <Befund art={m.halt ? (zerlege(m.befehl).code === 0 ? 'gut' : 'schlecht') : null}>
          {m.letzte
            ? m.letzte.text
            : 'Der Zähler steht auf Zelle 0. Starte das Programm oder geh Schritt für Schritt.'}
        </Befund>
        <Messwerte>
          <Messwert name="Phase" wert={m.letzte ? phase : 'bereit'} />
          <Messwert name="Befehle" wert={zahl(m.befehle)} />
          <Messwert
            name="Intel 4004 bräuchte"
            wert={zahl(Math.round(zeit4004(m.befehle) * 1e6))}
            einheit="µs"
          />
        </Messwerte>
        <Gruppe titel="Programm">
          <Segmente
            label="Vorlage"
            wert={vorlage}
            optionen={(Object.keys(PROGRAMME) as ProgrammId[]).map((k) => ({
              wert: k as ProgrammId | 'eigenes',
              name: PROGRAMME[k].name,
            }))}
            onWahl={(v) => {
              if (v === 'eigenes') return;
              const p = [...PROGRAMME[v].zellen];
              setVorlage(v);
              setProgramm(p);
              zurueck(p);
            }}
          />
          <Schalter an={alsZahl} onWechsel={setAlsZahl}>
            Speicher als bloße Zahlen zeigen
          </Schalter>
          <ol className={s.zellen} start={0}>
            {programm.map((w, i) => {
              const { code, adresse } = zerlege(w),
                daten = !istBefehl(programm, i);
              return (
                <li key={i} data-hier={i === m.zaehler && !m.halt ? '' : undefined}>
                  <span className={s.nr}>{i}</span>
                  <select
                    aria-label={`Zelle ${i}, Art`}
                    value={daten ? 'zahl' : code}
                    onChange={(e) =>
                      e.target.value === 'zahl'
                        ? setze(i, Math.min(w, 9))
                        : setze(
                            i,
                            kodiere(+e.target.value, BEFEHLE[+e.target.value]!.adresse ? adresse || 15 : 0),
                          )
                    }
                  >
                    {BEFEHLE.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                    <option value="zahl">Zahl</option>
                  </select>
                  {daten ? (
                    <input
                      type="number"
                      aria-label={`Zelle ${i}, Zahl`}
                      min={0}
                      max={15}
                      value={w}
                      onChange={(e) => setze(i, Math.min(15, +e.target.value))}
                    />
                  ) : BEFEHLE[code]!.adresse ? (
                    <input
                      type="number"
                      aria-label={`Zelle ${i}, Adresse`}
                      min={0}
                      max={15}
                      value={adresse}
                      onChange={(e) => setze(i, kodiere(code, Math.max(0, Math.min(15, +e.target.value))))}
                    />
                  ) : (
                    <span />
                  )}
                  <span className={s.roh}>{w}</span>
                </li>
              );
            })}
          </ol>
        </Gruppe>
        <Gruppe titel="Die acht Befehle">
          <dl className={s.befehle}>
            {BEFEHLE.map((b) => (
              <div key={b.code}>
                <dt>{b.name}</dt>
                <dd>{b.tut}</dd>
              </div>
            ))}
          </dl>
        </Gruppe>
      </Steuerung>
    </>
  );
}
/** Zellen hinter dem letzten Befehl, die nie angelaufen werden, zeigen wir als Zahl an */
function istBefehl(p: number[], i: number): boolean {
  if (p[i]! > 127) return false;
  const besucht = new Set<number>(),
    offen = [0];
  while (offen.length) {
    const k = offen.pop()!;
    if (besucht.has(k)) continue;
    besucht.add(k);
    const { code, adresse } = zerlege(p[k]!);
    if (code === 0 || code > 7) continue;
    if (code === 5) offen.push(adresse);
    else {
      offen.push((k + 1) % ZELLEN);
      if (code === 6) offen.push(adresse);
    }
  }
  return besucht.has(i) || p[i]! > 15;
}
