import { useCallback, useEffect, useRef, useState } from 'react';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { Knopf, Regler, Segmente } from '../../ui/index.tsx';
import { Kurve } from '../kurven.tsx';
import { MEHL, VORRAT, schlupf, type Brennholz, type Stein, type Zunder } from '../modelle/feuer.ts';
import {
  Befund,
  Griffe,
  Gruppe,
  Leinwand,
  Messwert,
  Messwerte,
  Steuerung,
  Tisch,
  useLabor,
  useProgramm,
} from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import { PLATZ, baue, type Brett, type Ereignis, type Feuerbank, type Platz } from './feuer.bild.ts';

export const text: VersuchsText = {
  aufgaben: {
    funke: 'Schlag Funken und bring den Zunder zum Glimmen. Nicht jeder Stein taugt dazu.',
    bohren: 'Gewinne Glut durch Reiben, bevor dir die Kraft ausgeht.',
    nass: 'Bohre eine Weile in feuchtem Holz. Bei welcher Temperatur bleibt es hängen?',
    flamme: 'Blas die Glut im Nest zur Flamme an.',
    scheit: 'Schichte das Holz so, dass am Ende dicke Scheite von allein weiterbrennen.',
  },
  erklaerung: [
    'Feuer braucht Brennstoff, Luft und Hitze. Holz und Luft gab es überall. Die Hitze musste von Hand entstehen, an einer winzigen Stelle und nur für einen Augenblick.',
    'Schlägt man Feuerstein auf Feuerstein, blitzt es, aber es zündet nichts. Erst Pyrit, eine Verbindung aus Eisen und Schwefel, gibt Splitter, die im Flug weiterbrennen. In Barnham in England lagen zwei Bruchstücke davon bei rund 400 000 Jahre alten Feuerstellen. Seit es Eisen gibt, schlägt man Stahl.',
    'Beim Bohren wird Bewegung zu Wärme. Wer doppelt so fest drückt oder doppelt so schnell zieht, bekommt doppelt so viel. Weiches Holz zerfällt dabei zu Staub, und in diesem Staub entsteht die Glut: Ab etwa 250 Grad kann Holz zu glimmen beginnen. Ob man schon in der Altsteinzeit bohrte, ist unbekannt. Holz vergeht, Pyrit bleibt.',
    'Feuchtes Holz bleibt bei hundert Grad stehen. Solange Wasser da ist, geht fast alle Wärme in den Dampf.',
    'Glut ist noch keine Flamme. Schwelendes Holz ist 450 bis 700 Grad heiß, eine Flamme mehr als doppelt so heiß. Pusten bringt Sauerstoff und kühlt zugleich. Wird die Glut heiß genug, tritt so viel brennbares Gas aus dem Nest, dass es sich entzündet.',
    'Dünnes Holz hat viel Oberfläche und wenig Masse. Es fängt schnell Feuer und ist schnell weg. Dickes braucht lange und hält lange. Ein einzelner Scheit geht trotzdem oft wieder aus, weil er seine Wärme in alle Richtungen verliert. Zwei nebeneinander strahlen sich gegenseitig an.',
  ],
  vereinfacht: `Beim Bohren läuft die Uhr anderthalbmal so schnell, an der Feuerstelle zwölfmal. Kraft der Arme, Reibung und Abrieb sind plausibel angenommen. Echte Hölzer unterscheiden sich stark, und wer es selbst versucht, braucht mehr als einen Anlauf. Wind, Regen und das Können beim Halten der Spindel fehlen.`,
  quellen: [
    'davis-2025',
    'stapert-1999',
    'sorensen-2018',
    'collina-1993',
    'hough-1928',
    'babrauskas-2002',
    'santoso-2019',
    'drysdale-2011',
  ],
};

const STEINE: { wert: Stein; name: string }[] = [
  { wert: 'feuerstein', name: 'Feuerstein' },
  { wert: 'pyrit', name: 'Pyrit' },
  { wert: 'stahl', name: 'Stahl' },
];
const HOELZER: { wert: Brett; name: string }[] = [
  { wert: 'weich', name: 'Weich, trocken' },
  { wert: 'hart', name: 'Hart, trocken' },
  { wert: 'nass', name: 'Weich, feucht' },
];
const START: Record<Platz, string> = {
  schlagen: 'Ein Feuerstein in der Hand, ein zweiter als Gegenstück, darunter Zunder. Schlag zu.',
  reiben:
    'Eine Spindel steht in einem Loch im Brett, ein Bogen dreht sie hin und her. Drück und zieh, bis Rauch aufsteigt.',
  nest: 'Die Glut liegt in einem Nest aus trockenen Fasern. Puste. Zu wenig Luft lässt sie dämmern, zu viel kühlt sie aus.',
  feuer:
    'Schichte erst das Holz auf, dann schieb das brennende Nest darunter. Es brennt nur gut eine halbe Minute.',
};
const LEGE: { art: Brennholz; name: string }[] = [
  { art: 'reisig', name: 'Reisig' },
  { art: 'aeste', name: 'Äste' },
  { art: 'scheit', name: 'Scheit' },
];

export default function FeuerMachen() {
  const { loese } = useLabor();
  const [platz, setPlatz] = useState<Platz>('schlagen');
  const [weg, setWeg] = useState<'schlagen' | 'reiben'>('schlagen');
  const [stein, setStein] = useState<Stein>('feuerstein');
  const [zunder, setZunder] = useState<Zunder>('schwamm');
  const [brett, setBrett] = useState<Brett>('weich');
  const [druck, setDruck] = useState(30);
  const [tempo, setTempo] = useState(0.8);
  const [bohrt, setBohrt] = useState(false);
  const [atem, setAtem] = useState(0);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: START.schlagen,
  });
  const [, bild] = useState(0);
  const r = useProgramm<Feuerbank>(useCallback((u) => baue(u), []));
  const st = r.da ? r.p.current?.stand : undefined;
  const plateau = useRef(0);

  useEffect(() => r.p.current?.zeige(platz), [platz, r.da, r.p]);
  useEffect(() => r.p.current?.zubehoer(stein, zunder), [stein, zunder, r.da, r.p]);
  useEffect(() => r.p.current?.brett(brett), [brett, r.da, r.p]);
  useEffect(() => r.p.current?.bohre(bohrt, druck, tempo), [bohrt, druck, tempo, r.da, r.p]);
  useEffect(() => r.p.current?.atme(atem), [atem, r.da, r.p]);

  const ereignis = (e: Ereignis): void => {
    const s = r.p.current?.stand;
    if (!s) return;
    if (e === 'schlag') {
      klang('abschlag');
      if (stein === 'feuerstein')
        setBefund({
          text:
            s.schlaege < 4
              ? 'Es blitzt kurz und kalt. Der Lichtfleck ist weg, bevor er den Zunder erreicht.'
              : `${zahl(s.schlaege)} Schläge, und nichts glimmt. Feuerstein ist schon Oxid und kann nicht brennen. Die Funken müssen vom Gegenstück kommen.`,
          art: s.schlaege < 4 ? null : 'schlecht',
        });
      else if (zunder === 'gras')
        setBefund({
          text:
            s.schlaege < 5
              ? 'Funken fliegen ins Gras und verlöschen.'
              : 'Gras ist zu grob. Ein Funke wiegt fast nichts und kann nur etwas entzünden, das noch feiner ist.',
          art: s.schlaege < 5 ? null : 'schlecht',
        });
      else
        setBefund({
          text:
            stein === 'pyrit'
              ? 'Helle Splitter springen ab und brennen im Flug weiter. Die meisten verfehlen den Zunder oder erlöschen vorher. Weiter.'
              : 'Stahl gibt mehr und größere Funken als Pyrit. Weiter.',
        });
    } else if (e === 'glut') {
      setBohrt(false);
      klang('gelungen');
      if (platz === 'schlagen') {
        loese('funke');
        setBefund({
          text: `Nach ${zahl(s.schlaege)} ${s.schlaege === 1 ? 'Schlag' : 'Schlägen'} frisst sich ein kleiner roter Punkt in den Zunder. Er brennt nicht, er glimmt. Leg ihn ins Nest.`,
          art: 'gut',
        });
      } else {
        loese('bohren');
        setBefund({
          text: `Der Rauch steigt weiter, obwohl du aufgehört hast. Im schwarzen Staub sitzt Glut. Nach ${zahl(Math.round(s.bohrer.zeit))} Sekunden bei ${zahl(Math.round(s.bohrer.spitze))} Grad an der Spitze.`,
          art: 'gut',
        });
      }
    } else if (e === 'erschoepft') {
      setBohrt(false);
      klang('dumpf');
      setBefund({
        text:
          brett === 'nass'
            ? 'Deine Arme geben auf. Das Holz dampft und wird kaum heißer.'
            : brett === 'hart'
              ? 'Deine Arme geben auf. Hartes Holz wird heiß, gibt aber kaum Staub her, in dem die Glut wachsen könnte.'
              : s.bohrer.mehl < MEHL
                ? 'Deine Arme geben auf, bevor genug Staub in der Kerbe liegt. Ruh dich kurz aus. Fang ruhig an und heb dir die Kraft für den Schluss auf.'
                : 'Deine Arme geben auf. Genug Staub liegt in der Kerbe, aber er ist zu kühl. Ruh dich kurz aus und zieh dann schneller.',
        art: 'schlecht',
      });
    } else if (e === 'flamme') {
      setAtem(0);
      klang('gelungen');
      loese('flamme');
      setBefund({
        text: `Das Nest flammt auf, nach ${zahl(Math.round(s.nest.zeit))} Sekunden. Die Glut war ${zahl(Math.round(s.nest.T / 10) * 10)} Grad heiß, das austretende Gas hat sich entzündet. Jetzt schnell unter das Holz.`,
        art: 'gut',
      });
    } else if (e === 'nestAus') {
      setAtem(0);
      klang('dumpf');
      setBefund({
        text:
          s.nest.glut <= 0
            ? 'Die Glut ist aufgezehrt, ohne dass das Nest heiß genug wurde. Du brauchst etwas anderen Wind.'
            : 'Zu viel Wind. Er trägt mehr Wärme fort, als die Glut erzeugt, und sie erlischt.',
        art: 'schlecht',
      });
    } else if (e === 'zweiScheite') {
      klang('gelungen');
      loese('scheit');
      setBefund({
        text: 'Zwei Scheite brennen und halten sich gegenseitig heiß. Das reicht für eine halbe Stunde. Wer jetzt nachlegt, muss so bald kein neues Feuer machen.',
        art: 'gut',
      });
    } else if (e === 'scheitAus')
      setBefund({
        text: 'Der Scheit ist wieder ausgegangen. Solange die Äste brannten, bekam er Wärme von ihnen. Allein verliert er sie in alle Richtungen. Ein zweiter daneben würde ihn anstrahlen.',
        art: 'schlecht',
      });
    else if (e === 'feuerAus') {
      klang('zisch');
      const f = s.feuer,
        z = (a: Brennholz): number => f.holz.filter((q) => q.art === a).length,
        ab = (a: Brennholz): boolean => f.holz.some((q) => q.art === a && (q.rest < 0.98 || q.brennt));
      const was = !f.holz.length
        ? 'Das Nest ist verbrannt, und es lag kein Holz darüber.'
        : !z('reisig')
          ? 'Das Nest ist verbrannt, das Holz nur angekohlt. Für den Anfang fehlt etwas Dünneres.'
          : z('aeste') && !ab('aeste')
            ? 'Das Reisig war verbrannt, bevor die Äste Feuer fingen. Mehr Reisig brennt nicht länger, aber heißer.'
            : z('scheit') === 1 && ab('scheit')
              ? 'Ein einzelner Scheit hält sich nicht. Solange die Äste brannten, bekam er Wärme von ihnen. Leg einen zweiten daneben.'
              : z('scheit') && !ab('scheit')
                ? 'Bis zum Scheit kam das Feuer nicht. Zwischen Reisig und Scheit fehlt eine Stufe.'
                : 'Alles Holz ist verbrannt. Für ein Feuer, das bleibt, braucht es dickere Stücke.';
      setBefund({ text: was, art: 'schlecht' });
    }
  };
  useEffect(() => {
    const p = r.p.current;
    if (!p) return;
    p.onStand = () => {
      const o = p.stand.bohrer;
      if (brett === 'nass' && bohrt) {
        plateau.current = o.spitze > 90 && o.spitze < 118 ? plateau.current + 0.14 : plateau.current;
        if (plateau.current > 7) {
          plateau.current = -99;
          loese('nass');
          setBefund({
            text: `Bei gut hundert Grad ist Schluss. Das Holz dampft, und solange Wasser nachkommt, geht deine ganze Arbeit in den Dampf.`,
            art: 'gut',
          });
        }
      }
      bild((n) => n + 1);
    };
    p.onEreignis = ereignis;
  });

  const gehe = (p: Platz): void => {
    setBohrt(false);
    setAtem(0);
    setPlatz(p);
    setBefund({ text: START[p] });
    if (p === 'nest') r.p.current?.neuesNest();
  };
  const glutDa =
    platz === 'schlagen'
      ? !!st && st.schlaege > 0 && befund.art === 'gut'
      : platz === 'reiben' && !!st?.bohrer.glut;
  const o = st?.bohrer,
    f = st?.feuer,
    n = st?.nest;
  const schritt = platz === 'nest' ? 'nest' : platz === 'feuer' ? 'feuer' : 'glut';
  const liegt = (a: Brennholz): number => f?.holz.filter((q) => q.art === a).length ?? 0;
  const brennstand = (a: Brennholz): string => {
    const alle = liegt(a),
      da = f?.zaehle(a) ?? 0,
      an = f?.zaehle(a, true) ?? 0;
    return !alle
      ? 'nichts gelegt'
      : !da
        ? 'verbrannt'
        : !f?.angezuendet
          ? `${alle} gelegt`
          : da === 1
            ? an
              ? 'brennt'
              : 'brennt nicht'
            : `${an} von ${da} ${an === 1 ? 'brennt' : 'brennen'}`;
  };
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={
            platz === 'schlagen'
              ? 'Feuerstein über einem Gegenstein, darunter Zunder auf einem Stück Rinde.'
              : platz === 'reiben'
                ? 'Feuerbohrer: Eine Spindel steckt in einem Brett, eine Bogenschnur dreht sie, in einer Kerbe sammelt sich Bohrmehl.'
                : platz === 'nest'
                  ? 'Glut in einem Nest aus trockenen Fasern.'
                  : 'Feuerstelle mit Steinkranz und aufgeschichtetem Holz.'
          }
        />
      </Tisch>
      <Griffe>
        {platz === 'schlagen' && (
          <Knopf art="haupt" onClick={() => (glutDa ? gehe('nest') : r.p.current?.schlage())}>
            {glutDa ? 'Ins Nest legen' : 'Schlagen'}
          </Knopf>
        )}
        {platz === 'reiben' && (
          <>
            <Knopf
              art="haupt"
              onClick={() => {
                if (glutDa) return gehe('nest');
                klang('klick');
                setBohrt((v) => !v);
              }}
            >
              {glutDa ? 'Ins Nest legen' : bohrt ? 'Absetzen' : 'Bohren'}
            </Knopf>
            <Regler
              label="Druck"
              wert={druck}
              min={10}
              max={110}
              schritt={5}
              text={`${zahl(druck)} N`}
              onWert={setDruck}
            />
            <Regler
              label="Tempo"
              wert={tempo}
              min={0.3}
              max={2.4}
              schritt={0.1}
              text={`${zahl(tempo, 1)} m/s`}
              onWert={setTempo}
            />
          </>
        )}
        {platz === 'nest' && (
          <>
            {n?.flamme ? (
              <Knopf art="haupt" onClick={() => gehe('feuer')}>
                Zur Feuerstelle
              </Knopf>
            ) : (
              n?.aus && (
                <Knopf
                  art="haupt"
                  onClick={() => (setAtem(0), setBefund({ text: START.nest }), r.p.current?.neuesNest())}
                >
                  Neue Glut
                </Knopf>
              )
            )}
            <Regler
              label="Pusten"
              wert={atem}
              min={0}
              max={6}
              schritt={0.1}
              text={`${zahl(atem, 1)} m/s`}
              disabled={n?.flamme || n?.aus}
              onWert={setAtem}
            />
          </>
        )}
        {platz === 'feuer' && (
          <>
            {f?.angezuendet ? (
              <Knopf
                art="haupt"
                onClick={() => {
                  setBefund({ text: START.feuer });
                  r.p.current?.raeume();
                }}
              >
                Neu aufschichten
              </Knopf>
            ) : (
              <Knopf
                art="haupt"
                onClick={() => {
                  klang('zisch');
                  setBefund({
                    text: 'Das Nest brennt. Jetzt muss das Dünnste zuerst Feuer fangen und das Nächstdickere anstecken. Du kannst weiter nachlegen.',
                  });
                  r.p.current?.zuende();
                }}
              >
                Nest darunterschieben
              </Knopf>
            )}
            {LEGE.map((q) => (
              <Knopf
                key={q.art}
                disabled={liegt(q.art) >= PLATZ[q.art]}
                onClick={() => r.p.current?.lege(q.art) && klang('dumpf')}
              >
                {q.name}
              </Knopf>
            ))}
          </>
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Schritt"
          wert={schritt}
          optionen={[
            { wert: 'glut', name: 'Glut gewinnen' },
            { wert: 'nest', name: 'Anblasen' },
            { wert: 'feuer', name: 'Nachlegen' },
          ]}
          onWahl={(v) => gehe(v === 'glut' ? weg : v)}
        />
        <Befund art={befund.art}>{befund.text}</Befund>
        {schritt === 'glut' && (
          <Segmente
            label="Weg zur Glut"
            wert={weg}
            optionen={[
              { wert: 'schlagen', name: 'Schlagen' },
              { wert: 'reiben', name: 'Reiben' },
            ]}
            onWahl={(v) => {
              setWeg(v);
              gehe(v);
            }}
          />
        )}
        {platz === 'schlagen' && (
          <>
            <Gruppe titel="Womit">
              <Segmente
                label="Gegen den Feuerstein"
                wert={stein}
                optionen={STEINE}
                onWahl={(v) => {
                  setStein(v);
                  setBefund({
                    text:
                      v === 'feuerstein'
                        ? 'Feuerstein auf Feuerstein.'
                        : v === 'pyrit'
                          ? 'Eine aufgeschlagene Pyritknolle. Innen glänzt sie golden und strahlig.'
                          : 'Ein gebogenes Stück Stahl. So machte man von der Eisenzeit bis ins 19. Jahrhundert Feuer.',
                  });
                }}
              />
              <Segmente
                label="Zunder"
                wert={zunder}
                optionen={[
                  { wert: 'schwamm', name: 'Zunderschwamm' },
                  { wert: 'gras', name: 'Trockenes Gras' },
                ]}
                onWahl={(v) => {
                  setZunder(v);
                  setBefund({
                    text:
                      v === 'schwamm'
                        ? 'Das weiche Innere eines Baumpilzes, geklopft wie Filz.'
                        : 'Ein Büschel trockenes Gras.',
                  });
                }}
              />
            </Gruppe>
            <Messwerte>
              <Messwert name="Schläge" wert={zahl(st?.schlaege ?? 0)} />
              <Messwert name="Brennende Funken" wert={zahl(st?.funken ?? 0)} />
            </Messwerte>
          </>
        )}
        {platz === 'reiben' && o && (
          <>
            <Segmente
              label="Holz"
              wert={brett}
              optionen={HOELZER}
              onWahl={(v) => {
                setBohrt(false);
                plateau.current = 0;
                setBrett(v);
                setBefund({
                  text:
                    v === 'weich'
                      ? 'Weiches Holz wie Linde oder Weide, gut getrocknet.'
                      : v === 'hart'
                        ? 'Hartes, dichtes Holz wie Eiche, gut getrocknet.'
                        : 'Weiches Holz, frisch vom Baum.',
                });
              }}
            />
            <Messwerte>
              <Messwert name="An der Spitze" wert={zahl(Math.round(o.spitze))} einheit="°C" />
              <Messwert
                name="Bohrmehl"
                wert={zahl(o.mehl, 2)}
                einheit="g"
                anteil={Math.min(1, o.mehl / MEHL)}
              />
              <Messwert
                name="Kraft in den Armen"
                wert={zahl(Math.round((o.kraft / VORRAT) * 100))}
                einheit="%"
                anteil={o.kraft / VORRAT}
                warnung={o.kraft < VORRAT * 0.25}
              />
              {schlupf(druck) > 0.1 && <Messwert name="Schnur" wert="rutscht durch" warnung />}
            </Messwerte>
            <Kurve
              label={`Temperatur an der Bohrerspitze über die Zeit, zuletzt ${Math.round(o.spitze)} Grad.`}
              reihen={[{ p: st.verlauf }]}
              x={[0, Math.max(40, Math.ceil(o.zeit / 20) * 20)]}
              y={[0, 480]}
              xName="Sekunden"
              yName="°C an der Spitze"
              xMarken={[[20, '20'], [40, '40'], ...(o.zeit > 40 ? ([[80, '80']] as const) : [])]}
              yMarken={[
                [100, '100'],
                [250, '250'],
                [400, '400'],
              ]}
              punkt={[o.zeit, o.spitze]}
            />
          </>
        )}
        {platz === 'nest' && n && (
          <Messwerte>
            <Messwert
              name="Glut"
              wert={n.aus ? 'erloschen' : zahl(Math.round(n.T / 10) * 10)}
              einheit={n.aus ? '' : '°C'}
            />
            <Messwert
              name="Glut übrig"
              wert={zahl(Math.round(n.glut * 100))}
              einheit="%"
              anteil={n.glut}
              warnung={n.glut < 0.25 && !n.flamme}
            />
            <Messwert
              name="Nest durchgeheizt"
              wert={zahl(Math.round(n.reif * 100))}
              einheit="%"
              anteil={n.reif}
            />
          </Messwerte>
        )}
        {platz === 'feuer' && f && (
          <Messwerte>
            <Messwert name="Wärme des Feuers" wert={zahl(f.leistung / 1000, 1)} einheit="kW" />
            {LEGE.map((q) => (
              <Messwert key={q.art} name={q.name} wert={brennstand(q.art)} />
            ))}
          </Messwerte>
        )}
      </Steuerung>
    </>
  );
}
