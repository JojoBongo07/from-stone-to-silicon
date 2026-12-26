import { useMemo, useState, type CSSProperties } from 'react';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { Weltkarte } from '../../karte/Weltkarte.tsx';
import { punkt } from '../../karte/projektion.ts';
import { Knopf, Regler, cx } from '../../ui/index.tsx';
import {
  GOLD_JE_GERAET,
  LAENDER,
  ROH,
  ROHSTOFFE,
  WEG_CHIP,
  anteil,
  erzFuer,
  knapp,
  passend,
  rang,
  rest,
  richtig,
  type Land,
} from '../modelle/rohstoffe.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './rohstoffe.module.css';

export const text: VersuchsText = {
  aufgaben: {
    ausfall: 'Finde das Land, ohne das die meisten Rohstoffe knapp werden.',
    ring: 'Sammle genug alte Telefone für einen Goldring von 4 Gramm.',
    weg: 'Bringe den Weg vom Quarz zum Chip in die richtige Reihenfolge.',
  },
  erklaerung: [
    'In einem Telefon lassen sich mehr als fünfzig Metalle nachweisen, viele davon nur als Spur. Kein Land besitzt alle. Der Handel, der in der Bronzezeit Zinn über Tausende Kilometer zum Kupfer brachte, umspannt heute die ganze Erde.',
    'Selten ist dabei oft weniger das Erz als die Fabrik, die es reinigt. Seltene Erden gibt es auf jedem Kontinent, ihre Trennung beherrschen wenige Betriebe. Deshalb kann ein einzelnes Land zum Engpass werden.',
    'Viele Metalle fallen nur nebenbei an: Gallium bei Aluminium, Indium bei Zink, Kobalt bei Kupfer. Steigt die Nachfrage, lässt sich die Menge kaum allein erhöhen.',
    'Der reine Metallwert eines Geräts liegt bei gut einem Dollar. Trotzdem enthält eine Platine mehr Gold, Kupfer und Palladium je Tonne als die Erze, die heute abgebaut werden. Alte Telefone sind ein reiches Bergwerk, solange sie nicht in der Schublade liegen.',
  ],
  vereinfacht:
    'Fördermengen sind Schätzungen für 2024. Lager, Wiederverwertung und Ersatzstoffe bleiben beim Ausfall eines Landes außer Acht, ebenso die Frage, wo weiterverarbeitet wird. „Knapp“ heißt hier: weniger als die Hälfte der heutigen Weltmenge.',
  quellen: ['usgs-2025', 'bookhagen-2020', 'banza-2018', 'calvo-2016', 'graedel-2015', 'vikstroem-2013'],
};

const proz = (a: number): string => (a > 0.985 ? '99' : zahl(Math.round(a * 100))) + ' %';
const START = [3, 0, 5, 1, 6, 4, 2];

export default function Rohstoffe() {
  const { loese } = useLabor();
  const [id, setId] = useState('silizium');
  const [aus, setAus] = useState<ReadonlySet<Land>>(new Set());
  const [geraete, setGeraete] = useState(1);
  const [gehalt, setGehalt] = useState(1.5);
  const [folge, setFolge] = useState<number[]>(START);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Tippe auf einen Rohstoff und sieh, woher er kommt. Tippe auf ein Land, um es ausfallen zu lassen.',
  });
  const r = ROH[id]!,
    reihen = rang(r),
    fehlt = useMemo(() => knapp(aus), [aus]);
  const bester = useMemo(
    () => Math.max(...(Object.keys(LAENDER) as Land[]).map((l) => knapp(new Set([l])).length)),
    [],
  );

  const schalte = (l: Land): void => {
    const n = new Set(aus);
    if (!n.delete(l)) n.add(l);
    setAus(n);
    klang('schalter');
    const k = knapp(n),
      namen = [...n].map((x) => LAENDER[x].name).join(', ');
    if (!n.size) return setBefund({ text: 'Alle Länder liefern wieder.' });
    setBefund({
      text: k.length
        ? `Ohne ${namen} fällt bei ${k.length} von ${ROHSTOFFE.length} Rohstoffen mehr als die Hälfte weg: ${k.map((x) => x.name).join(', ')}.`
        : `Ohne ${namen} wird es enger, aber kein Rohstoff verliert die Hälfte.`,
      art: k.length ? 'schlecht' : null,
    });
    if (n.size === 1 && k.length === bester) loese('ausfall');
  };
  const tausche = (i: number, d: number): void => {
    const f = [...folge];
    [f[i], f[i + d]] = [f[i + d]!, f[i]!];
    setFolge(f);
    klang('klick');
    if (richtig(f)) {
      loese('weg');
      klang('gelungen');
      setBefund({
        text: 'So wird aus einem Kiesel ein Rechner. Zwischen dem ersten und dem letzten Schritt liegen Monate und meist mehrere Kontinente.',
        art: 'gut',
      });
    }
  };
  const kreise = reihen.map(([l, a]) => ({ l, a, p: punkt(...LAENDER[l].ort), R: 4 + Math.sqrt(a) * 62 }));
  const gold = GOLD_JE_GERAET * geraete,
    erz = erzFuer(geraete, gehalt);
  return (
    <>
      <Tisch>
        <div className={s.tisch} style={{ '--punkt': epochenfarbe('silizium').flint } as CSSProperties}>
          <div className={s.karte}>
            <Weltkarte label={`Herkunft von ${r.name}`}>
              {[...kreise].reverse().map(({ l, a, p: [x, y], R }, i) => {
                const weg = aus.has(l);
                // Ragt der Name in einen größeren Kreis, steht er darunter
                const eng = kreise.some(
                  (k) => k.R > R && Math.hypot(k.p[0] - x, k.p[1] - (y - R - 14)) < k.R + 14,
                );
                return (
                  <g
                    key={l}
                    className={cx(s.land, weg && s.weg)}
                    role="button"
                    tabIndex={0}
                    aria-pressed={weg}
                    aria-label={`${LAENDER[l].name}, ${proz(a)}${weg ? ', fällt aus' : ''}`}
                    onClick={() => schalte(l)}
                    onKeyDown={(e) =>
                      (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), schalte(l))
                    }
                  >
                    <circle cx={x} cy={y} r={Math.max(16, R)} className={s.griff} />
                    <circle cx={x} cy={y} r={R} />
                    {(a > 0.075 || i > reihen.length - 3) && (
                      <text x={x} y={R > 25 ? y : eng ? y + R + 18 : y - R - 9}>
                        {LAENDER[l].name}
                        {R > 25 && (
                          <tspan x={x} dy="1.15em">
                            {proz(a)}
                          </tspan>
                        )}
                      </text>
                    )}
                  </g>
                );
              })}
            </Weltkarte>
          </div>
          <ul className={s.kacheln}>
            {ROHSTOFFE.map((x) => {
              const b = rest(x, aus);
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    aria-pressed={x.id === id}
                    aria-label={`${x.name}, ${proz(b)} verfügbar`}
                    data-knapp={b < 0.5 || undefined}
                    onClick={() => setId(x.id)}
                  >
                    <i style={{ height: `${b * 100}%` }} aria-hidden="true" />
                    <b>{x.z}</b>
                    <span>{x.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </Tisch>
      <Griffe>
        <Regler
          label="Alte Telefone"
          wert={geraete}
          min={1}
          max={400}
          text={`${zahl(geraete)} ${geraete === 1 ? 'Gerät' : 'Geräte'}`}
          onWert={(n) => {
            setGeraete(n);
            if (GOLD_JE_GERAET * n >= 4) loese('ring');
          }}
        />
        <Regler
          label="Goldgehalt im Erz"
          wert={gehalt}
          min={0.5}
          max={10}
          schritt={0.5}
          text={`${zahl(gehalt, 1)} g je Tonne`}
          onWert={setGehalt}
        />
        {aus.size > 0 && (
          <Knopf
            icon="neustart"
            onClick={() => (setAus(new Set()), setBefund({ text: 'Alle Länder liefern wieder.' }))}
          >
            Alle Länder liefern
          </Knopf>
        )}
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Messwerte>
          <Messwert
            name="Gold in den Telefonen"
            wert={gold < 1 ? zahl(gold * 1000) : zahl(gold, 2)}
            einheit={gold < 1 ? 'mg' : 'g'}
            anteil={gold / 4}
          />
          <Messwert
            name="Gestein für dasselbe Gold"
            wert={erz < 1000 ? zahl(erz, erz < 10 ? 1 : 0) : zahl(erz / 1000, 2)}
            einheit={erz < 1000 ? 'kg' : 't'}
          />
          <Messwert
            name="Knappe Rohstoffe"
            wert={`${fehlt.length} von ${ROHSTOFFE.length}`}
            warnung={fehlt.length > 0}
          />
        </Messwerte>
        <Gruppe titel={`${r.name}: ${r.teil}`}>
          <p className="lese">{r.wofuer}</p>
          <table className={s.tabelle}>
            <caption>Anteil an der Weltmenge 2024 ({r.stufe})</caption>
            <tbody>
              {reihen.slice(0, 5).map(([l, a]) => (
                <tr key={l} data-weg={aus.has(l) || undefined}>
                  <th scope="row">{LAENDER[l].name}</th>
                  <td>
                    <span style={{ width: `${a * 100}%` }} />
                  </td>
                  <td>{proz(anteil(r, l))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Vom Gestein zum Bauteil</h3>
          <ol className={s.weg}>
            {r.weg.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ol>
        </Gruppe>
        <Gruppe titel="Vom Quarz zum Chip">
          <p className="lese">
            Ordne die sieben Schritte.{' '}
            {richtig(folge)
              ? 'Alle sitzen.'
              : `${passend(folge)} davon stehen schon richtig hinter ihrem Vorgänger.`}
          </p>
          <ol className={s.folge}>
            {folge.map((x, i) => (
              <li key={x}>
                <span>{WEG_CHIP[x]}</span>
                <button
                  type="button"
                  disabled={i === 0}
                  aria-label={`„${WEG_CHIP[x]}“ nach oben`}
                  onClick={() => tausche(i, -1)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 10.5 8 5l5 5.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  disabled={i === folge.length - 1}
                  aria-label={`„${WEG_CHIP[x]}“ nach unten`}
                  onClick={() => tausche(i, 1)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 5.5 8 11l5-5.5" />
                  </svg>
                </button>
              </li>
            ))}
          </ol>
        </Gruppe>
      </Steuerung>
    </>
  );
}
