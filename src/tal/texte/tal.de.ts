import type { ArbeitId, BauId, StoffId, WeltId } from '../typen.ts';

/** Namen und Sätze zu allem, was im Tal vorkommt */
export const WELT_TEXT: Record<
  WeltId,
  { n: string; vorbild: string; text: string; hat: string; fehlt: string }
> = {
  aue: {
    n: 'Das Flusstal',
    vorbild: 'Westasien',
    text: 'Wilder Weizen, Ziegen und Rinder leben schon hier. Der Fluss macht die Felder reich und, wenn niemand aufpasst, salzig.',
    hat: 'Zugtiere, Kupfer, Eisen',
    fehlt: 'Zinn liegt hinter dem Pass',
  },
  savanne: {
    n: 'Die Savanne',
    vorbild: 'Westafrika',
    text: 'Rote Erde voller Eisen, Gold im Bachsand, Hirse und Rinder. Vielleicht folgt hier auf Stein gleich Eisen.',
    hat: 'Eisen, Gold, Zinn',
    fehlt: 'Salz und Kupfer bringen nur Karawanen',
  },
  kueste: {
    n: 'Die Küste',
    vorbild: 'Japan und Südostasien',
    text: 'Das Meer ernährt viele Menschen, lange bevor jemand ein Feld anlegt. Der schwarze Sand am Strand ist Erz.',
    hat: 'Fisch, Salz, Eisensand',
    fehlt: 'Kupfer und Zinn kommen übers Wasser',
  },
  hochland: {
    n: 'Das Hochland',
    vorbild: 'Anden und Mexiko',
    text: 'Steile Hänge, Obsidian, Gold und Kupfer, dazu Mais und Kartoffeln. Nur ein Tier, das den Pflug zieht, gibt es nicht.',
    hat: 'Zinn, Kupfer, Gold',
    fehlt: 'Eisen liegt weit hinter den Bergen',
  },
};

export const ARBEIT_TEXT: Record<ArbeitId, { n: string; t: string }> = {
  sammeln: { n: 'Sammeln', t: 'Früchte, Samen und Wurzeln. Mit dem Wald schwindet, was man findet.' },
  jagen: { n: 'Jagen', t: 'Wer zu viel jagt, trifft im nächsten Jahr auf leere Pfade.' },
  fischen: { n: 'Fischen', t: 'Fisch gibt es jedes Jahr, aber nur so viel, wie das Gewässer hergibt.' },
  felder: { n: 'Felder', t: 'Ernährt viele Menschen auf wenig Land. Der Boden will gepflegt werden.' },
  herden: { n: 'Herden', t: 'Milch, Fleisch, Wolle und Dung. Weide braucht offenes Land.' },
  rohstoffe: { n: 'Rohstoffe', t: 'Holz, Ton, Stein und Erz. Ohne sie steht das Handwerk still.' },
  handwerk: {
    n: 'Handwerk',
    t: 'Gutes Werkzeug hilft bei fast jeder Arbeit. Was übrig bleibt, lässt sich tauschen.',
  },
  bauen: { n: 'Bauen', t: 'Manche Erfindung wirkt erst, wenn viele sie im Großen bauen.' },
  versuchen: { n: 'Versuchen', t: 'Arbeit an den Ideen, die ihr verfolgt. Die meisten Versuche misslingen.' },
  lehren: {
    n: 'Lehren',
    t: 'Können lebt in Köpfen und Händen. Wird es nicht weitergegeben, stirbt es mit ihnen.',
  },
  erkunden: { n: 'Erkunden', t: 'Bringt neue Fundorte und neue Nachbarn.' },
  handel: { n: 'Handel', t: 'Bringt fehlende Rohstoffe und fremde Ideen. Weite Wege brauchen mehr Hände.' },
};
export const GRUPPEN: { id: string; n: string; a: ArbeitId[] }[] = [
  { id: 'nahrung', n: 'Nahrung', a: ['sammeln', 'jagen', 'fischen', 'felder', 'herden'] },
  { id: 'werk', n: 'Werkstoff und Werk', a: ['rohstoffe', 'handwerk', 'bauen'] },
  { id: 'wissen', n: 'Wissen und Wege', a: ['versuchen', 'lehren', 'erkunden', 'handel'] },
];

export const STOFF_TEXT: Record<StoffId, string> = {
  feuerstein: 'Feuerstein',
  ton: 'Ton',
  kalk: 'Kalk',
  kupfer: 'Kupfer',
  zinn: 'Zinn',
  gold: 'Gold',
  eisenerz: 'Eisenerz',
  kohle: 'Kohle',
  sand: 'Quarzsand',
  salz: 'Salz',
  magnetit: 'Magnetstein',
  erdoel: 'Erdöl',
};

export const ORT_TEXT: Record<string, { n: string; t: string }> = {
  fluss: { n: 'Fluss', t: 'Er war schon immer da.' },
  bergsee: { n: 'Bergsee', t: 'Er war schon immer da.' },
  riff: { n: 'Riff', t: 'Es war schon immer da.' },
  eichenhuegel: { n: 'Eichenhügel', t: 'Holz und Eicheln.' },
  nebelwald: { n: 'Nebelwald', t: 'Holz, Pilze, Nebel.' },
  kuestenwald: { n: 'Küstenwald', t: 'Holz und Kastanien.' },
  galeriewald: { n: 'Galeriewald', t: 'Ein grünes Band am Wasser.' },
  steppe: { n: 'Steppe', t: 'Offenes Land mit wilden Herden.' },
  grashang: { n: 'Grashang', t: 'Hier weiden wilde Lamas.' },
  lichtung: { n: 'Lichtung', t: 'Offenes Land zwischen den Bäumen.' },
  grasland: { n: 'Grasland', t: 'Offenes Land mit großen Herden.' },
  feuersteinhang: { n: 'Feuersteinhang', t: 'Schwarze Knollen im weißen Kalk.' },
  obsidianfeld: { n: 'Obsidianfeld', t: 'Schwarzes Glas aus dem Vulkan.' },
  steinkliff: { n: 'Steinkliff', t: 'Guter, harter Stein.' },
  steinfeld: { n: 'Steinfeld', t: 'Guter, harter Stein.' },
  tonbank: { n: 'Tonbank', t: 'Grauer Ton, weich und formbar.' },
  termitenhuegel: { n: 'Termitenhügel', t: 'Feiner Ton, von Termiten aufgeschichtet.' },
  salzquelle: { n: 'Salzquelle', t: 'Das Wild leckt hier den Boden.' },
  salzsee: { n: 'Salzsee', t: 'Eine weiße Fläche, auf der nichts wächst.' },
  salzpfannen: { n: 'Salzpfannen', t: 'In flachen Becken dampft die Sonne das Meer ein.' },
  sandbank: { n: 'Sandbank', t: 'Heller Quarzsand in der Flussschleife.' },
  quarzstrand: { n: 'Quarzstrand', t: 'Weißer, fast reiner Quarzsand.' },
  quarzbank: { n: 'Quarzbank', t: 'Heller Quarzsand im trockenen Bachbett.' },
  goldbach: { n: 'Goldbach', t: 'Im Sand funkelt es gelb.' },
  goldsand: { n: 'Goldsand', t: 'Nach dem Regen funkelt es gelb im Bachbett.' },
  kupferberg: { n: 'Grüner Berg', t: 'Grüne Flecken auf dem Fels: Kupfer.' },
  kupferader: { n: 'Kupferader', t: 'Ein grüner Streifen zieht durch den Hang.' },
  kalkfelsen: { n: 'Kalkfelsen', t: 'Weißer Stein, der im Feuer zu Pulver zerfällt.' },
  korallenkalk: { n: 'Korallenkalk', t: 'Alte Riffe, hoch über dem Wasser.' },
  roterhuegel: { n: 'Roter Hügel', t: 'Schwerer Stein, der die Hände rot färbt: Eisenerz.' },
  roteerde: { n: 'Rote Erde', t: 'Hier ist der Boden selbst das Erz.' },
  schwarzerstrand: { n: 'Schwarzer Strand', t: 'Schwere schwarze Körner: Eisensand.' },
  eisenberg: { n: 'Eisenberg', t: 'Schwerer roter Stein. Manche Brocken ziehen einander an.' },
  zinnader: { n: 'Zinnader', t: 'Dunkle Körner, viel schwerer, als sie aussehen.' },
  zinnkies: { n: 'Zinnkies', t: 'Dunkle Körner, viel schwerer, als sie aussehen.' },
  erdpech: { n: 'Erdpechquelle', t: 'Schwarzes Öl tritt aus dem Boden.' },
  schwarzerhang: { n: 'Schwarzer Hang', t: 'Ein dunkles Band im Fels. Es brennt.' },
};

export const NACHBAR_TEXT: Record<string, { n: string; die: string; den: string; t: string }> = {
  passleute: {
    n: 'Passleute',
    die: 'die Passleute',
    den: 'den Passleuten',
    t: 'Bergleute und Schmiede hinter dem hohen Pass.',
  },
  unterlauf: {
    n: 'Leute vom Unterlauf',
    die: 'die Leute vom Unterlauf',
    den: 'den Leuten vom Unterlauf',
    t: 'Städter am großen Strom. Sie zählen, schreiben und graben Kanäle.',
  },
  reiter: {
    n: 'Reiter der Steppe',
    die: 'die Reiter der Steppe',
    den: 'den Reitern der Steppe',
    t: 'Sie ziehen mit Herden und Wagen und erzählen, was sie unterwegs gesehen haben.',
  },
  kuestenstreifen: {
    n: 'Küstenleute',
    die: 'die Küstenleute',
    den: 'den Küstenleuten',
    t: 'Fischer und Weberinnen zwischen Wüste und Meer.',
  },
  regenwald: {
    n: 'Waldleute',
    die: 'die Waldleute',
    den: 'den Waldleuten',
    t: 'Sie gärtnern im Regenwald, machen schwarze Erde und kennen jede Heilpflanze.',
  },
  jenseits: {
    n: 'Leute von jenseits des Meeres',
    die: 'die Leute von jenseits des Meeres',
    den: 'den Leuten von jenseits des Meeres',
    t: 'Fremde auf großen Schiffen, mit Eisen, Rädern und Papier.',
  },
  inselleute: {
    n: 'Inselleute',
    die: 'die Inselleute',
    den: 'den Inselleuten',
    t: 'Seefahrer, die nach den Sternen steuern.',
  },
  festland: {
    n: 'Leute vom Festland',
    die: 'die Leute vom Festland',
    den: 'den Leuten vom Festland',
    t: 'Ein großes Reich über dem Wasser. Bronze, Schrift und Papier sind dort alltäglich.',
  },
  gewuerzhaendler: {
    n: 'Gewürzhändler',
    die: 'die Gewürzhändler',
    den: 'den Gewürzhändlern',
    t: 'Sie kommen mit dem Monsun und rechnen mit der Null.',
  },
  seeufer: {
    n: 'Leute vom Seeufer',
    die: 'die Leute vom Seeufer',
    den: 'den Leuten vom Seeufer',
    t: 'Fischer, Töpferinnen und Hirten am flachen See.',
  },
  waldleute: {
    n: 'Waldleute',
    die: 'die Waldleute',
    den: 'den Waldleuten',
    t: 'Sie roden mit Beilen und schmelzen Eisen zwischen den Bäumen.',
  },
  karawanen: {
    n: 'Karawanen',
    die: 'die Karawanen',
    den: 'den Karawanen',
    t: 'Sie durchqueren die Wüste mit Salz, Kupfer und Büchern.',
  },
};

export const BAU_TEXT: Record<BauId, { n: string; t: string }> = {
  dorf: { n: 'Dorf', t: 'Feste Häuser statt Lager. Familien wachsen schneller, Krankheiten auch.' },
  steinkreis: { n: 'Steinkreis', t: 'Ein Ort, an dem sich alle treffen. Er hält das Tal zusammen.' },
  ofenplatz: { n: 'Ofenplatz', t: 'Mehrere Öfen nebeneinander, das Feuer geht nie ganz aus.' },
  kanal: { n: 'Kanäle', t: 'Wasser für das ganze Feldland.' },
  terrassen: { n: 'Terrassenhang', t: 'Stufe um Stufe wird aus dem Hang ein Garten.' },
  hafen: { n: 'Hafen', t: 'Eine Mole, an der auch schwere Boote liegen können.' },
  strasse: { n: 'Straße', t: 'Gepflastert, entwässert und bis zum Talrand geführt.' },
  rennofen: { n: 'Rennöfen', t: 'Schlanke Öfen aus Lehm, in denen aus Erz Eisen wird.' },
  schule: {
    n: 'Schule',
    t: 'Ein Haus, in dem die Jungen lernen, auch von Menschen, die sie nie getroffen haben.',
  },
  muehle: { n: 'Mühle', t: 'Der Fluss mahlt Tag und Nacht.' },
  wasserleitung: { n: 'Wasserleitung', t: 'Frisches Wasser für jede Gasse, Kanäle für das schmutzige.' },
  spital: { n: 'Haus für Kranke', t: 'Betten, Kräutergarten und Menschen, die Pflege gelernt haben.' },
  hochofen: { n: 'Hochofen', t: 'Er brennt monatelang ohne Pause.' },
  druckerei: { n: 'Druckerei', t: 'Aus einer Seite werden an einem Tag Hunderte.' },
  akademie: { n: 'Akademie', t: 'Hier wird gestritten, gemessen und veröffentlicht.' },
  zeche: { n: 'Bergwerk', t: 'Förderturm, Schacht und Stollen.' },
  fabrik: { n: 'Fabrik', t: 'Eine Dampfmaschine treibt hundert Maschinen an.' },
  bahn: { n: 'Eisenbahn', t: 'Schienen vom Bahnhof bis über den Talrand hinaus.' },
  kraftwerk: { n: 'Kraftwerk', t: 'Turbinen, Leitungen und Licht in jedem Fenster.' },
  labor: { n: 'Forschungslabor', t: 'Physik, Chemie und Rechenmaschinen unter einem Dach.' },
  windpark: { n: 'Sonnen- und Windpark', t: 'Strom ohne Rauch.' },
  reinraum: { n: 'Reinraum', t: 'Die sauberste Luft des Tals. Hier entsteht aus Silizium ein Chip.' },
};

/** Nachwirkungen früherer Entscheidungen; `gut`: ja, nein oder beides */
export const MARKE_TEXT: Record<string, { n: string; gut: boolean | null }> = {
  schonwald: { n: 'Schonzeit im Wald: Er wächst schneller nach, Holz ist knapper', gut: true },
  recht: { n: 'Gemeinsames Recht: mehr Zusammenhalt', gut: true },
  geheim: { n: 'Gehütetes Geheimnis: besserer Handel, Können verblasst leichter', gut: null },
  kuerzer: { n: 'Kurzer Arbeitstag: weniger Waren, mehr Zusammenhalt und Neugier', gut: null },
  vielfalt: { n: 'Viele Sorten: etwas weniger Ertrag, keine Pflanzenseuche mehr', gut: true },
  gerste: { n: 'Salzfeste Sorten: weniger Ertrag, Salz schadet kaum noch', gut: null },
  saatarm: { n: 'Wenig Saatgut: Die Felder tragen ein Drittel weniger', gut: false },
  winter: { n: 'Schwaches Licht: Felder, Sammeln und Herden bringen weniger', gut: false },
  sparsam: { n: 'Sparsamkeit: etwas weniger Waren', gut: null },
  zoegern: { n: 'Zögern: Versuche gehen langsamer', gut: false },
  ungleich: { n: 'Ungleichheit: mehr Waren, weniger Zusammenhalt', gut: null },
  verwaltung: { n: 'Verwaltung: größere Speicher, mehr Ordnung', gut: true },
  steinbau: { n: 'Häuser aus Stein: kein Dorfbrand mehr', gut: true },
  impfzwang: { n: 'Impfpflicht: gesünder, aber mit Ärger', gut: null },
  impfwissen: { n: 'Vertrauen in die Impfung: gesünder', gut: true },
  absonderung: { n: 'Absonderung: Der Handel ruht fast ganz', gut: false },
  haerte: { n: 'Bewachte Fabrik: mehr Waren, viel weniger Zusammenhalt', gut: null },
  waffen: { n: 'Waffenhandel: Einnahmen und Unruhe', gut: null },
  hochgelegen: { n: 'Dorf auf der Höhe: keine Flutschäden', gut: true },
  draenage: { n: 'Ablaufgräben: Das Salz verschwindet', gut: true },
  sauber: { n: 'Umgebaute Anlagen: viel weniger Rauch', gut: true },
  kopien: { n: 'Abschriften an zwei Orten: kein Archivbrand mehr', gut: true },
  zugtiere: { n: 'Eigene Zugtiere: Pflug und Wagen werden möglich', gut: true },
};

export const VERMAECHTNIS_TEXT: Record<string, { n: string; ziel: string; da: string }> = {
  silizium: {
    n: 'Vom Stein zum Silizium',
    ziel: 'Baue einen Reinraum.',
    da: 'Im Reinraum entsteht der erste Chip des Tals.',
  },
  satt: {
    n: 'Vierzig satte Generationen',
    ziel: 'Vierzig Generationen in Folge ohne Hunger.',
    da: 'Seit vierzig Generationen hat hier niemand gehungert.',
  },
  wald: {
    n: 'Das grüne Tal',
    ziel: 'Vierzig Generationen lang mehr als 300 Menschen bei dichtem Wald.',
    da: 'Hier leben viele Menschen, und der Wald steht noch.',
  },
  gedaechtnis: {
    n: 'Nichts vergessen',
    ziel: 'Sechzig Fertigkeiten, ohne je eine zu verlieren.',
    da: 'Sechzig Fertigkeiten, und keine ging verloren.',
  },
  drehscheibe: {
    n: 'Drehscheibe',
    ziel: 'Übernimm zwölf Fertigkeiten von Nachbarn.',
    da: 'Zwölf Mal habt ihr von anderen gelernt.',
  },
  eigen: {
    n: 'Eigene Wege',
    ziel: 'Finde fünfundvierzig Fertigkeiten selbst.',
    da: 'Fünfundvierzig Fertigkeiten habt ihr selbst gefunden.',
  },
  stadt: {
    n: 'Stadt der Zehntausend',
    ziel: 'Zehntausend Menschen leben im Tal.',
    da: 'Zehntausend Menschen leben im Tal.',
  },
  himmel: {
    n: 'Klarer Himmel',
    ziel: 'Baue einen Sonnen- und Windpark, solange die Luft gut ist.',
    da: 'Strom für alle, und nachts sieht man die Sterne.',
  },
};
