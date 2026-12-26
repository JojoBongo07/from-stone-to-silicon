import { zahl } from '../../core/time.ts';
import { generationen, generationenDativ, menschen } from './saetze.de.ts';

const keineEine = (n: number): string => (n === 0 ? 'keine' : n === 1 ? 'eine' : zahl(n));

/** Beschriftungen und Hinweise der Spieloberfläche */
export const UI = {
  titel: 'Das Tal',
  vorspann:
    'Dreißig Menschen, ein Tal und alles, was ihre Großeltern wussten. Wie weit kommen sie, wenn du entscheidest, wer was tut?',
  regel:
    'Zwölf Hände stehen für alle, die arbeiten können. Je weniger davon Nahrung beschaffen müssen, desto mehr bleiben für alles andere.',
  welcher: 'Wo soll es beginnen?',
  vorbild: (v: string) => `Vorbild: ${v}`,
  hat: 'Vorhanden',
  fehlt: 'Fern',
  beginnen: 'Hier beginnen',
  weiterspielen: 'Weiterspielen',
  stand: (g: number, m: number) => `Generation ${zahl(g)}, ${menschen(m)}`,
  geendet: 'erloschen',
  loeschen: 'Spielstand löschen',
  loeschenFrage: (n: string) => `„${n}“ endgültig löschen?`,
  ja: 'Löschen',
  nein: 'Behalten',
  laden: 'Spielstand einlesen',
  geladen: 'Spielstand eingelesen.',
  ladefehler: 'Diese Datei enthält keinen Spielstand aus dem Tal.',
  voll: 'Acht Täler sind gespeichert. Lösche eines, um ein neues zu beginnen.',
  sichern: 'Spielstand sichern',
  gesichert: 'Spielstand als Datei gesichert.',
  nichtGesichert: 'Es wurde keine Datei gesichert.',
  nichtDa: 'Dieses Tal gibt es nicht mehr',
  nichtDaText:
    'Der Spielstand wurde gelöscht oder liegt in einem anderen Browser. Gesicherte Dateien kannst du in der Auswahl einlesen.',
  ueberModell: 'So rechnet das Tal',
  zurAuswahl: 'Alle Täler',
  menue: 'Spielstand',

  generation: 'Generation',
  menschen: 'Menschen',
  ansicht: 'Inhalt der Tafel',
  arbeit: 'Arbeit',
  ideen: 'Ideen',
  koennen: 'Können',
  land: 'Land',
  chronik: 'Chronik',

  haende: 'Zwölf Hände',
  frei: (n: number) =>
    n === 0 ? 'Alle verteilt' : n === 1 ? 'Eine Hand ist frei' : `${zahl(n)} Hände sind frei`,
  gebunden: (n: number) => (n === 1 ? 'Eine Hand ist gebunden' : `${zahl(n)} Hände sind gebunden`),
  mehr: (a: string) => `${a}: eine Hand mehr`,
  weniger: (a: string) => `${a}: eine Hand weniger`,
  handZahl: (a: string, n: number) =>
    `${a}: ${n === 0 ? 'keine Hand' : n === 1 ? 'eine Hand' : `${n} Hände`}`,
  leeren: 'Alle zurücknehmen',
  rat: 'Rat der Alten',
  ratText: 'Die Alten verteilen die Hände, wie sie es für vernünftig halten.',
  weiter: 'Eine Generation weiter',
  weiterViele: 'Weiter, bis etwas geschieht',
  halt: 'Anhalten',
  erstWaehlen: 'Erst entscheiden',

  // Vorausschau
  ernaehrt: (n: number) => `ernährt ${zahl(n)}`,
  nahrungFuer: (n: number, m: number) => `Nahrung für ${zahl(n)} von ${zahl(m)}`,
  nahrungGenug: (n: number, m: number) => `Nahrung für ${zahl(n)}, ihr seid ${zahl(m)}`,
  ausVorrat: 'Den Rest deckt der Vorrat.',
  hunger: (n: number, vorrat: boolean) =>
    vorrat
      ? `Trotz Vorrat ${n === 1 ? 'würde' : 'würden'} ${menschen(n)} hungern.`
      : `${menschen(n).replace(/^e/, 'E')} ${n === 1 ? 'würde' : 'würden'} hungern.`,
  dann: (n: number) => `Danach etwa ${menschen(n)}.`,
  stoffeKnapp: (p: number) => `Material reicht zu ${p} %`,
  bedarf: (p: number) => `deckt ${p} % des Bedarfs`,
  keinBedarf: 'niemand braucht Material',
  werkzeug: (p: number) => (p >= 100 ? 'Werkzeug für alle' : `Werkzeug für ${p} %`),
  ueberschuss: 'dazu Ware zum Tauschen',
  bauFertig: (n: string, g: number) => `${n} in ${generationenDativ(g)}`,
  bauNichts: 'nichts in Arbeit',
  bauSteht: 'es fehlt etwas',
  ideeFertig: (n: string, g: number) => `${n} in etwa ${generationenDativ(g)}`,
  ideeKeine: 'keine Idee gewählt',
  ideeStockt: 'Voraussetzungen fehlen',
  haelt: (n: number, alle: number) =>
    n === alle
      ? 'hält alles Können lebendig'
      : alle - n === 1
        ? 'eine Fertigkeit verblasst'
        : `${zahl(alle - n)} Fertigkeiten verblassen`,
  naechsterFund: (g: number) => (g <= 1 ? 'bald etwas Neues' : `etwas Neues in ${generationenDativ(g)}`),
  allesBekannt: 'alles ist bekannt',
  tauschMit: (l: string) => `erreicht ${l}`,
  tauschZuSchwach: 'reicht noch nicht bis zum nächsten Nachbarn',
  tauschNiemand: 'noch kennt ihr niemanden',
  nochNicht: 'kann hier noch niemand',

  // Ideen
  verfolgt: (n: number) => `Verfolgt, höchstens drei: ${n}`,
  verfolgen: 'Verfolgen',
  verfolgtKnopf: 'Wird verfolgt',
  beobachtung: 'Selbst beobachtet',
  vonNachbar: (d: string) => `Gesehen bei ${d}`,
  ausSchrift: 'Steht in alten Schriften',
  fehltNoch: 'Es fehlt',
  reif: 'Alles da',
  fortschritt: (p: number) => `${p} % der Mühe`,
  keineIdeen:
    'Noch keine offene Beobachtung. Neues fällt auf, wo gearbeitet wird: Schicke Hände zu verschiedenen Arbeiten.',
  allesGefunden:
    'Ihr könnt alles, was dieses Spiel kennt. In der Wirklichkeit geht es an dieser Stelle weiter.',
  ahnungen: 'Ahnungen',
  ahnungArbeit: (a: string[]) => `Beim ${a.join(' und ')} könnte jemandem etwas auffallen.`,
  ahnungMenschen: (n: number) => `Manches ergibt sich erst, wenn mehr als ${zahl(n)} Menschen zusammenleben.`,
  ahnungStoff: 'Im Tal liegt etwas, das ihr noch nicht gefunden habt.',
  ahnungFern: 'Manchen Stoff gibt es nur bei Nachbarn.',
  ahnungZeit: 'Jemand grübelt schon. Es braucht nur noch einen Zufall.',

  // Bauen
  imGrossen: 'Im Großen bauen',
  imGrossenText:
    'Eine Erfindung ändert wenig, solange nur wenige sie nutzen. Voll wirkt sie erst, wenn ihr sie im Großen baut.',
  baustelle: 'In Arbeit',
  bauen: 'Bauen',
  abbrechen: 'Aufhören',
  kosten: (g: number) => (Number.isFinite(g) ? `etwa ${generationen(g)}` : 'braucht Hände beim Bauen'),
  keinBau: 'Zurzeit gibt es nichts Großes zu bauen.',

  // Können
  mosaik: 'Alles Können, in der Reihenfolge der Geschichte',
  kann: (n: number, alle: number) => `${zahl(n)} von ${zahl(alle)}`,
  kraft: 'Verbreitung',
  kraftStufe: ['fast vergessen', 'wenige können es', 'einige können es', 'viele können es', 'alle können es'],
  kleinesWerk: (b: string) => `Wirkt erst zu vier Zehnteln. Voll mit: ${b}.`,
  seit: (g: number) => `seit Generation ${zahl(g)}`,
  immer: 'seit jeher',
  schrift: 'steht in Schriften',
  unbekannt: 'Noch unbekannt',
  nurIdee: 'Eine Idee',
  imArchiv: 'Im Archiv',
  wirkt: 'Wirkung',
  geuebtBei: (a: string) => `Bleibt lebendig beim ${a}`,

  // Land
  zustand: 'Zustand',
  werte: {
    halt: [
      'Zusammenhalt',
      'Sinkt er unter 20, zerbricht die Gemeinschaft. Bilder, Feste und gemeinsames Recht stärken ihn, Größe zehrt an ihm.',
    ],
    gesund: ['Gesundheit', 'Bestimmt, wie viele Kinder groß werden und wie schwer Seuchen treffen.'],
    vorrat: ['Vorrat', 'Überbrückt schlechte Jahre. Ohne Speicher verdirbt alles.'],
    wald: ['Wald', 'Liefert Holz, Beeren und Wild. Öfen und Felder drängen ihn zurück.'],
    wild: ['Wild', 'Wer viel jagt, muss warten, bis es sich erholt.'],
    boden: ['Boden', 'Jede Ernte zehrt an ihm. Dung und Kompost bauen ihn auf.'],
    salz: ['Salz im Boden', 'Kommt mit dem Wasser der Kanäle und bleibt, wenn es nicht ablaufen kann.'],
    luft: ['Luft', 'Kohle und Öl machen sie schlechter und den Regen unsicher.'],
  } as Record<string, [string, string]>,
  wertVon: (n: string, v: number) => `${n}: ${v} von 100.`,
  nachwirkungen: 'Nachwirkungen',
  fundorte: 'Fundorte',
  unentdeckt: (n: number) =>
    n === 1 ? 'Ein Ort ist noch unentdeckt.' : `${zahl(n)} Orte sind noch unentdeckt.`,
  nachbarn: 'Nachbarn',
  keineNachbarn: 'Ihr wisst von niemandem sonst. Hände beim Erkunden ändern das.',
  tauscht: 'Tausch',
  keinTausch: 'kein Tausch',
  inNot: (g: number) => `in Not, noch ${generationen(g)}`,
  gunst: ['misstrauisch', 'zurückhaltend', 'freundlich', 'verbündet'],
  haben: (l: string) => `Haben ${l}.`,
  handelAb: (die: string, h: number) => `erreicht ${die} ab ${h === 1 ? 'einer Hand' : `${zahl(h)} Händen`}`,
  braucht: (h: number) =>
    `Dorthin ${h === 1 ? 'braucht es eine Hand' : `braucht es ${zahl(h)} Hände`} im Handel.`,

  // Chronik
  geschehen: 'In dieser Generation',
  still: 'Eine ruhige Generation.',
  bohrkern: 'Bohrkern des Tals',
  inChronik: 'Alles in der Chronik',
  bohrkernText: (g: number) =>
    `Jede Schicht ist eine Generation. ${g < 2 ? `Noch liegt ${g ? 'erst eine' : 'keine'} da.` : `${generationen(g)} liegen übereinander.`}`,
  schicht: (g: number, m: number) => `Generation ${zahl(g)}: ${menschen(m)}`,
  vermaechtnisse: 'Vermächtnisse',
  vermaechtnisText: 'Kein Tal muss alles erreichen. Such dir aus, wofür eures bekannt sein soll.',
  rueckblick: 'Rückblick',

  // Ereignis
  aufklappen: 'Ereignis aufklappen',
  einklappen: 'Ereignis einklappen',
  gehtNicht: 'geht gerade nicht',
  echo: 'So war es wirklich',
  entschieden: 'Entschieden',
  verstanden: 'Weiter',

  // Rückblick
  rueckTitel: (g: number) => `${generationen(g).replace(/^e/, 'E')} im Tal`,
  rueckKette: 'Eure Reihenfolge und die der Geschichte',
  rueckKetteText:
    'Links steht, wann ihr etwas konntet, rechts, wann es wirklich zum ersten Mal auftauchte. Kreuzen sich zwei Linien, ging euer Tal einen anderen Weg.',
  euer: 'Euer Tal',
  geschichte: 'Geschichte',
  rueckZahlen: (selbst: number, fremd: number, verloren: number) =>
    `${keineEine(selbst).replace(/^[ke]/, (a) => a.toUpperCase())} ${selbst < 2 ? 'Fertigkeit' : 'Fertigkeiten'} habt ihr selbst gefunden, ${keineEine(fremd)} von anderen gelernt${verloren ? `, ${keineEine(verloren)} zwischendurch vergessen` : ' und keine vergessen'}.`,
  umgekehrt: (a: string, b: string) => `${a} kam bei euch vor ${b}. In der Geschichte war es umgekehrt.`,
  fertigText:
    'Im Reinraum zeichnet Licht Muster auf eine Scheibe aus Silizium. Dasselbe Element steckte im Feuerstein, mit dem hier alles begann.',
  rueckZiel:
    'Du hast vieles gewusst, was damals niemand wissen konnte: dass es Bronze geben wird, dass sich Schrift lohnt, wohin die Reise geht. Die Menschen, die das alles wirklich erfanden, lösten nur das Problem, das gerade vor ihnen lag. Ein Ziel hatte die Geschichte nicht.',
  weiterImTal: 'Zurück ins Tal',
  neuesTal: 'Ein anderes Tal',
  erloschenTitel: 'Das Tal ist still geworden',
  erloschenText:
    'Kleine Gruppen sind verletzlich. Ein paar schlechte Jahre genügen, und es sind zu wenige übrig, um Kinder großzuziehen und alles Können weiterzugeben. In der frühen Menschheitsgeschichte ist das vermutlich oft geschehen.',

  modell: [
    'Eine Runde steht für eine Generation. In Wirklichkeit vergingen zwischen Ackerbau und Schrift Tausende Jahre, also weit über hundert Generationen. Das Spiel strafft die langen Pausen.',
    'Kleine Gemeinschaften verlieren hier leichter ihr Können. Diese Idee stammt von Joseph Henrich, Adam Powell und anderen. Krist Vaesen und Kollegen halten sie für schlecht belegt.',
    'Ackerbau ernährt hier zunächst kaum mehr Menschen je Hand als Sammeln, aber mehr auf derselben Fläche. Samuel Bowles kam für die ersten Bauern zu einem ähnlichen Ergebnis. Dass mit der Sesshaftigkeit mehr Kinder zur Welt kamen, zeigen Gräberfelder auf mehreren Kontinenten.',
    'Alle Nachbarn und Täler sind erfunden. Ihre Rohstoffe, Pflanzen und Tiere folgen wirklichen Landschaften.',
    'Die Zahlen sind gewählt, damit das Spiel in zwei bis drei Stunden zu schaffen ist. Sie sagen nichts darüber, wie schnell Geschichte verlaufen muss.',
  ],
  modellQuellen: [
    'powell-2009',
    'henrich-2004',
    'vaesen-2016',
    'bowles-2011',
    'bocquet-appel-2011',
    'warde-2006',
  ],

  szene: (n: string, m: number, wald: number, l: string) =>
    `Dreidimensionale Ansicht: ${n} mit ${m === 1 ? 'einem Menschen' : menschen(m)}, ${wald} % Wald. ${l}`,
  aufbau: 'Das Tal wird aufgebaut',
  ohne3d: 'Dein Browser zeigt gerade keine 3D-Grafik. Das Spiel funktioniert auch ohne sie.',
  ziehen: 'Ziehen dreht die Ansicht, zwei Finger oder Mausrad holen sie heran.',
  hinweisWeg: 'Verstanden',
};

export const HINWEIS_TEXT: Record<string, string> = {
  haende:
    'Jede Hand steht für ein Zwölftel aller, die arbeiten. Verteile sie mit Plus und Minus. Die Zeile unten sagt dir, ob es für alle reicht.',
  idee: 'Eine Beobachtung ist noch keine Erfindung. Verfolge sie unter „Ideen“ und schicke Hände zum Versuchen.',
  verblasst:
    'Können lebt in Menschen. Ein Teil davon verblasst gerade: Mehr Hände beim Lehren helfen, oder die Arbeit, bei der man es braucht.',
  knapp:
    'Wild und Beeren reichen nur für eine kleine Gruppe. Wer mehr werden will, braucht neue Nahrung oder besseres Werkzeug.',
  dorf: 'Ihr könnt Vorräte halten. Mit einem Dorf würdet ihr sesshaft: mehr Kinder, bessere Felder, aber auch mehr Krankheiten.',
  bau: 'Diese Erfindung wirkt bisher nur im Kleinen. Unter „Ideen“ kannst du sie im Großen bauen lassen.',
  nachbar:
    'Ihr habt Nachbarn. Hände im Handel bringen fehlende Stoffe und fremde Ideen, sofern ihr etwas zu bieten habt.',
  stoff: 'Für manche Idee fehlt ein Stoff. Erkunden bringt neue Fundorte, Handel die Schätze der Nachbarn.',
  mangel:
    'Es fehlt an Holz, Ton oder Erz. Mehr Hände bei den Rohstoffen lassen Handwerk und Bau wieder arbeiten.',
  wald: 'Öfen und Felder fressen den Wald. Er wächst langsam nach. Fällt er unter ein Drittel, leidet auch der Boden.',
};
