import type { WeltId } from '../typen.ts';

/** Name, Beobachtung (wie die Idee entsteht) und was sich ändert, sobald sie gelingt */
export interface KoennenText {
  n: string;
  spur: string;
  da: string;
}

export const KOENNEN_TEXT: Record<string, KoennenText> = {
  // ------------------------------------------------ mitgebracht
  steinwerkzeug: {
    n: 'Steinwerkzeug',
    spur: 'Schon die Großeltern konnten es.',
    da: 'Scharfe Abschläge schneiden Fleisch, Holz und Leder.',
  },
  feuer: {
    n: 'Feuer',
    spur: 'Schon die Großeltern konnten es.',
    da: 'Wärme, Licht und gekochtes Essen. Wer Feuer machen kann, muss es nicht mehr hüten.',
  },
  speer: {
    n: 'Speer',
    spur: 'Schon die Großeltern konnten es.',
    da: 'Er hält Abstand zwischen Jäger und Hörnern.',
  },
  kleidung: {
    n: 'Kleidung',
    spur: 'Schon die Großeltern konnten es.',
    da: 'Geschabte Felle halten Wind und Kälte ab.',
  },
  // ------------------------------------------------ streifen
  schnur: {
    n: 'Schnur',
    spur: 'Bast wird fester, wenn man ihn beim Sammeln zwischen den Fingern dreht.',
    da: 'Zwei gedrehte Stränge halten einander fest. Aus Schnur werden Netze, Beutel und Fallen.',
  },
  schaeftung: {
    n: 'Griff und Klinge',
    spur: 'Mit einem Stiel trifft die Klinge härter als mit der Hand.',
    da: 'Stein, Holz und Schnur ergeben ein Werkzeug aus drei Teilen. Bricht die Klinge, bleibt der Stiel.',
  },
  nadel: {
    n: 'Nähnadel',
    spur: 'Ein Knochensplitter mit Loch zieht die Sehne gleich hinter sich her.',
    da: 'Genähte Kleidung sitzt eng und hält warm. Mehr Kinder überstehen die kalten Nächte.',
  },
  bildkunst: {
    n: 'Bilder',
    spur: 'Im Feuerschein sieht ein Felsbuckel aus wie der Rücken eines Tieres.',
    da: 'Bilder halten fest, wovon die Alten erzählen. Die Jungen lernen schneller.',
  },
  reibstein: {
    n: 'Reibstein',
    spur: 'Zerriebene Samen machen satter als ganze.',
    da: 'Aus harten Körnern wird Mehl, aus Mehl wird Brei. Gräser zählen jetzt zum Essen.',
  },
  angelhaken: {
    n: 'Angelhaken',
    spur: 'An einem gebogenen Splitter bleibt ein Fisch hängen.',
    da: 'Haken aus Knochen und Muschel holen Fische aus Tiefen, die kein Speer erreicht.',
  },
  hund: {
    n: 'Hund',
    spur: 'Ein Wolf bleibt in der Nähe des Lagers und flieht nicht mehr.',
    da: 'Er wittert, was Menschen übersehen, und warnt bei Nacht.',
  },
  bogen: {
    n: 'Pfeil und Bogen',
    spur: 'Ein gebogener Ast schnellt zurück und schleudert fort, was auf ihm liegt.',
    da: 'Der Bogen speichert Kraft langsam und gibt sie auf einmal ab. Auch scheues Wild kommt in Reichweite.',
  },
  boot: {
    n: 'Boot',
    spur: 'Ein hohler Stamm trägt mehr als ein voller.',
    da: 'Der Einbaum öffnet das Wasser: tiefe Fischgründe, andere Ufer, neue Nachbarn.',
  },
  speicher: {
    n: 'Speicher',
    spur: 'In einer trockenen, abgedeckten Grube ist das Korn noch nach Monaten gut.',
    da: 'Vorrat überbrückt schlechte Jahre. Zurücklassen kann man ihn allerdings nicht.',
  },
  keramik: {
    n: 'Keramik',
    spur: 'Neben dem Feuer ist ein Klumpen Ton hart wie Stein geworden.',
    da: 'Töpfe kochen weich, was roh ungenießbar war, und halten Mäuse vom Vorrat fern.',
  },
  // ------------------------------------------------ bleiben
  ackerbau: {
    n: 'Ackerbau',
    spur: 'Wo im letzten Jahr Körner verschüttet wurden, stehen jetzt Halme.',
    da: 'Säen heißt warten. Das Feld ernährt mehr Menschen auf derselben Fläche und bindet sie an den Ort.',
  },
  viehhaltung: {
    n: 'Viehhaltung',
    spur: 'Gefangene Jungtiere werden zahm und laufen den Kindern nach.',
    da: 'Die Herde ist ein Vorrat auf Beinen. Mit den Tieren ziehen auch neue Krankheiten ein.',
  },
  steinbeil: {
    n: 'Geschliffenes Beil',
    spur: 'Eine auf dem Reibstein geschliffene Klinge splittert nicht so leicht.',
    da: 'Das Beil fällt Bäume. Aus Wald werden Äcker und Balken.',
  },
  lehmziegel: {
    n: 'Lehmziegel',
    spur: 'Getrocknete Lehmklumpen lassen sich stapeln.',
    da: 'Ein Ziegel gleicht dem anderen. Mauern wachsen schnell und brauchen wenig Holz.',
  },
  fermentation: {
    n: 'Vergären',
    spur: 'Vergessener Brei schäumt und schmeckt sauer, macht aber niemanden krank.',
    da: 'Vergorenes hält länger. Und wer miteinander trinkt, redet miteinander.',
  },
  kompost: {
    n: 'Düngen',
    spur: 'Auf dem alten Abfallhaufen steht das Korn am höchsten.',
    da: 'Asche, Mist und Küchenreste kommen zurück aufs Feld. Der Boden erschöpft sich langsamer.',
  },
  webstuhl: {
    n: 'Webstuhl',
    spur: 'Sind die Fäden einmal aufgespannt, zieht man die Querfäden viel schneller ein.',
    da: 'Aus Kette und Schuss wird Stoff. Er wärmt, trocknet rasch und lässt sich tauschen.',
  },
  toepferofen: {
    n: 'Töpferofen',
    spur: 'In der Grube unter der Glut werden Töpfe so hart, dass sie klingen.',
    da: 'Eine Kammer hält die Hitze zusammen: tausend Grad. Damit steht die Tür zu den Metallen offen.',
  },
  kupfer: {
    n: 'Gehämmertes Kupfer',
    spur: 'Ein rötlicher Stein splittert nicht unter dem Hammer, er wird flach.',
    da: 'Metall lässt sich formen statt brechen. Gediegen ist es selten, eher Schmuck als Werkzeug.',
  },
  gold: {
    n: 'Gold',
    spur: 'Im Bachsand glänzt etwas, das nie anläuft.',
    da: 'Für Werkzeug ist Gold zu weich. Als Zeichen für Rang und Wert taugt es überall.',
  },
  kerbstock: {
    n: 'Zählkerben',
    spur: 'Niemand weiß mehr, wer wie viele Körbe eingelagert hat.',
    da: 'Eine Kerbe je Korb. Zum ersten Mal steht eine Zahl außerhalb des Kopfes.',
  },
  toepferscheibe: {
    n: 'Töpferscheibe',
    spur: 'Dreht sich die Unterlage, muss niemand mehr um den Topf herumlaufen.',
    da: 'Die Scheibe dreht, die Hände bleiben ruhig. Es ist die erste Maschine, die ihren Schwung speichert.',
  },
  bewaesserung: {
    n: 'Bewässerung',
    spur: 'Neben dem übergelaufenen Bach bleiben die Halme auch in trockenen Wochen grün.',
    da: 'Gräben bringen Wasser, wohin der Regen nicht reicht. Sie verlangen Absprachen, und das Wasser lässt Salz zurück.',
  },
  terrassen: {
    n: 'Terrassenbau',
    spur: 'Hinter einer eingestürzten Mauer hat sich am Hang gute Erde gesammelt.',
    da: 'Mauern ohne Mörtel halten Erde und Wasser am Berg. Die Felder steigen den Hang hinauf.',
  },
  pflug: {
    n: 'Pflug',
    spur: 'Ein Rind zieht den Grabstock schneller, als zehn Leute hacken.',
    da: 'Mit Tieren vor dem Pflug bestellt eine Familie viel mehr Land als mit der Hacke.',
  },
  rad: {
    n: 'Rad und Wagen',
    spur: 'Auf runden Hölzern rollt selbst ein schwerer Stamm.',
    da: 'Rad, Achse, Zugtier und ebener Weg gehören zusammen. Fehlt eines, bleibt das Rad ein Spielzeug.',
  },
  segel: {
    n: 'Segel',
    spur: 'Ein aufgespannter Mantel schiebt das Boot schneller als zwei Ruderer.',
    da: 'Der Wind arbeitet ohne Lohn. Schwere Waren reisen jetzt über das Wasser.',
  },
  kupferverhuettung: {
    n: 'Kupferschmelze',
    spur: 'Am Rand des Töpferofens sind aus grünem Stein rote Tropfen geworden.',
    da: 'Aus Stein wird Metall: Die Kohle nimmt dem Erz den Sauerstoff. Das Feuer frisst dafür ganze Hänge Holz.',
  },
  waage: {
    n: 'Waage',
    spur: 'Beim Tauschen gibt es Streit, welcher Beutel schwerer ist.',
    da: 'Gewicht wird vergleichbar, auch unter Fremden. Messen wird zur Gewohnheit.',
  },
  kalender: {
    n: 'Kalender',
    spur: 'Geht die Sonne hinter dem spitzen Gipfel auf, beginnt bald der Regen.',
    da: 'Wer die Tage zählt, sät zur rechten Zeit. Der Himmel ist das erste Messgerät.',
  },
  // ------------------------------------------------ Städte und Schrift
  bronze: {
    n: 'Bronze',
    spur: 'Mit etwas dunklem Erz aus der Ferne wird Kupfer erst flüssiger und dann härter.',
    da: 'Ein Teil Zinn auf neun Teile Kupfer. Zinn ist selten: Wer Bronze will, braucht Freunde in der Ferne.',
  },
  schrift: {
    n: 'Schrift',
    spur: 'Neben den Zahlzeichen taucht ein kleines Bild auf: eine Ähre.',
    da: 'Worte überleben die Menschen, die sie gesprochen haben. Können verschwindet nicht mehr so leicht mit den Letzten, die es hatten.',
  },
  strasse: {
    n: 'Straßenbau',
    spur: 'Im Regen bleiben die Träger auf dem ausgetretenen Pfad stecken.',
    da: 'Ein fester Weg verbindet Nachbarn das ganze Jahr.',
  },
  kanalisation: {
    n: 'Kanalisation',
    spur: 'Wo das Abwasser in den Gassen steht, sind die Kinder öfter krank.',
    da: 'Sauberes Wasser hinein, schmutziges hinaus. In einer Stadt rettet kaum etwas mehr Leben.',
  },
  glas: {
    n: 'Glas',
    spur: 'Im Ofen sind Sand und Asche zu einem klaren Tropfen verschmolzen.',
    da: 'Ein Stoff, durch den man hindurchsieht. Erst ist er Schmuck, später wird er das Auge der Wissenschaft.',
  },
  eisen: {
    n: 'Eisen',
    spur: 'Roter Stein hinterlässt im heißen Ofen einen schwammigen grauen Klumpen.',
    da: 'Das Erz liegt fast überall. Eisen braucht keine fernen Partner wie Bronze, aber sehr viel Holzkohle.',
  },
  alphabet: {
    n: 'Alphabet',
    spur: 'Händler kürzen die vielen Zeichen ab und schreiben nur noch Laute.',
    da: 'Zwei bis drei Dutzend Zeichen genügen. Lesen lernen nun auch Leute, die keine Schreiber sind.',
  },
  muenze: {
    n: 'Münzgeld',
    spur: 'Bei jedem Tausch wird dasselbe Metall von neuem gewogen.',
    da: 'Der Stempel bürgt für das Gewicht. Fremde handeln miteinander, ohne sich zu kennen.',
  },
  stahl: {
    n: 'Stahl',
    spur: 'Eine Klinge, die lange in der Glut lag, bleibt länger scharf.',
    da: 'Ein wenig Kohlenstoff macht Eisen hart, rasches Abkühlen noch härter.',
  },
  heilkunst: {
    n: 'Heilkunst',
    spur: 'Wer die Fälle vergleicht, erkennt, was hilft und was nicht.',
    da: 'Aufgeschriebene Fälle, gelernte Pflege, ein Haus für Kranke.',
  },
  wassermuehle: {
    n: 'Wassermühle',
    spur: 'Der Bach dreht ein hineingehaltenes Schaufelrad, ohne müde zu werden.',
    da: 'Zum ersten Mal mahlt weder Mensch noch Tier. Es mahlt der Fluss.',
  },
  papier: {
    n: 'Papier',
    spur: 'Zerstampfte Fasern und Lumpen trocknen auf dem Sieb zu einem dünnen Blatt.',
    da: 'Leicht, biegsam und billig. Schreiben ist nicht länger kostbar.',
  },
  zahlen: {
    n: 'Rechnen mit Null',
    spur: 'In den Listen fehlt ein Zeichen für „nichts“.',
    da: 'Der Platz einer Ziffer bestimmt ihren Wert, die Null hält ihn frei. Rechnen kann nun jeder lernen.',
  },
  bergbau: {
    n: 'Schachtbau',
    spur: 'Die Brocken an der Oberfläche sind aufgelesen, die Ader führt in die Tiefe.',
    da: 'Schächte brauchen Stützen, Licht und frische Luft. Der Berg gibt mehr her, verlangt aber Können.',
  },
  // ------------------------------------------------ Wege und Werkstätten
  gusseisen: {
    n: 'Gusseisen',
    spur: 'Bei sehr starkem Luftzug läuft das Eisen flüssig aus dem Ofen.',
    da: 'Blasebälge am Wasserrad machen Eisen flüssig. Es füllt Formen wie einst die Bronze.',
  },
  kompass: {
    n: 'Kompass',
    spur: 'Ein schwarzer Stein auf einem schwimmenden Holz dreht sich immer in dieselbe Richtung.',
    da: 'Norden bleibt Norden, auch bei Nebel und Nacht.',
  },
  nutzpflanzen: {
    n: 'Fremde Feldfrüchte',
    spur: 'Im Gepäck der Händler liegen Knollen und Körner, die hier niemand kennt.',
    da: 'Die neuen Pflanzen wachsen dort, wo die alten versagen. Dasselbe Land ernährt mehr Menschen.',
  },
  schiesspulver: {
    n: 'Schießpulver',
    spur: 'Ein Gemisch aus der Heilküche verpufft mit Knall und Rauch.',
    da: 'Es sprengt Fels im Bergwerk und Mauern im Krieg.',
  },
  raederuhr: {
    n: 'Räderuhr',
    spur: 'Ein fallendes Gewicht dreht ein Zahnrad, aber viel zu schnell.',
    da: 'Die Hemmung teilt den Fall in gleiche Schritte. Handwerker lernen dabei, genaue Räder zu bauen.',
  },
  brille: {
    n: 'Geschliffene Linsen',
    spur: 'Durch einen Glastropfen gesehen wird die Schrift groß.',
    da: 'Mit Brille arbeiten Handwerker und Gelehrte viele Jahre länger. Die Linse wird zum Werkzeug.',
  },
  buchdruck: {
    n: 'Buchdruck',
    spur: 'Ein Siegel macht hundertmal dasselbe Zeichen.',
    da: 'Ein Satz Lettern, tausend gleiche Seiten. Was an so vielen Orten steht, löscht kein Brand mehr aus.',
  },
  fernrohr: {
    n: 'Fernrohr',
    spur: 'Zwei Linsen hintereinander holen den fernen Berg heran.',
    da: 'Am Himmel tauchen Berge und Monde auf, mit denen niemand gerechnet hat. Umgedreht zeigt die Optik das ganz Kleine.',
  },
  zeitschrift: {
    n: 'Wissenschaft',
    spur: 'Zwei Gelehrte streiten und beschließen, den Versuch vor Zeugen zu wiederholen.',
    da: 'Versuche werden veröffentlicht, nachgeprüft und verbessert. Aus Einzelnen wird ein Gespräch über Generationen.',
  },
  gravitation: {
    n: 'Gesetze der Bewegung',
    spur: 'Der fallende Stein und der kreisende Mond scheinen derselben Regel zu folgen.',
    da: 'Wenige Gleichungen gelten für Himmel und Erde. Maschinen lassen sich berechnen, ehe man sie baut.',
  },
  vakuum: {
    n: 'Luftdruck',
    spur: 'Keine Saugpumpe hebt Wasser höher als zehn Meter.',
    da: 'Wir leben am Grund eines Luftmeeres. Sein Druck leistet Arbeit, sobald man ihm einen leeren Raum anbietet.',
  },
  // ------------------------------------------------ Kohle und Dampf
  kokshochofen: {
    n: 'Kokshochofen',
    spur: 'Holzkohle wird knapp, und im Berg liegt ein schwarzer Stein, der brennt.',
    da: 'Koks ersetzt Holzkohle. Der Wald atmet auf, die Luft nicht.',
  },
  dampfmaschine: {
    n: 'Dampfmaschine',
    spur: 'In den Schächten steigt das Wasser schneller, als man es heben kann.',
    da: 'Feuer hebt Wasser. Kraft hängt nicht länger an Muskeln, Bächen oder Wind.',
  },
  pockenimpfung: {
    n: 'Pockenimpfung',
    spur: 'Wer die Kühe melkt, bekommt die Pocken nicht.',
    da: 'Eine harmlose Krankheit schützt vor einer tödlichen.',
  },
  drehbank: {
    n: 'Drehbank',
    spur: 'Von Hand gefeilt passt kein Kolben genau in seinen Zylinder.',
    da: 'Ein Schlitten führt den Stahl ruhiger als jede Hand. Maschinen bauen nun Maschinen.',
  },
  batterie: {
    n: 'Batterie',
    spur: 'Zwei Metalle und Salzwasser kribbeln auf der Zunge.',
    da: 'Zum ersten Mal fließt Strom, solange man will. Die Versuche haben ein neues Werkzeug.',
  },
  lokomotive: {
    n: 'Lokomotive',
    spur: 'Auf glatten Schienen rollt eine Last, die auf der Straße stecken bliebe.',
    da: 'Waren, Briefe und Menschen fahren nach Fahrplan. Das Land rückt zusammen.',
  },
  elektromagnet: {
    n: 'Elektromagnet',
    spur: 'Neben einem Draht, durch den Strom fließt, zuckt die Kompassnadel.',
    da: 'Strom macht Magnetismus. Man kann ihn einschalten und wieder abschalten.',
  },
  generator: {
    n: 'Generator',
    spur: 'Schiebt man einen Magneten in eine Spule, schlägt der Zeiger aus.',
    da: 'Bewegung wird Strom. Was sich hier dreht, kann weit entfernt leuchten.',
  },
  telegraf: {
    n: 'Telegraf',
    spur: 'Der Magnet am Ende des langen Drahtes klickt im selben Augenblick.',
    da: 'Nachrichten sind schneller als jeder Bote. Die Antwort kommt noch am selben Tag.',
  },
  boole: {
    n: 'Rechnen mit Ja und Nein',
    spur: '„Und“, „oder“ und „nicht“ verhalten sich wie Rechenzeichen.',
    da: 'Denken lässt sich in Formeln schreiben. In der wirklichen Geschichte blieb das über achtzig Jahre ohne technischen Nutzen.',
  },
  bessemer: {
    n: 'Massenstahl',
    spur: 'Luft, durch flüssiges Eisen geblasen, macht es heißer statt kälter.',
    da: 'In Minuten wird aus Roheisen Stahl. Lange Brücken und hohe Häuser werden bezahlbar.',
  },
  keimtheorie: {
    n: 'Keimtheorie',
    spur: 'Im Brunnenwasser der Kranken wimmelt es unter der Linse.',
    da: 'Kleinste Lebewesen machen krank. Abkochen, Händewaschen und reines Wasser schützen ganze Städte.',
  },
  maxwell: {
    n: 'Elektromagnetische Felder',
    spur: 'Aus den Messungen folgt eine Geschwindigkeit. Es ist die des Lichts.',
    da: 'Licht ist eine Welle aus elektrischen und magnetischen Feldern. Dann muss es noch andere geben.',
  },
  periodensystem: {
    n: 'Periodensystem',
    spur: 'Nach dem Gewicht geordnet, kehren die Eigenschaften der Stoffe wieder.',
    da: 'Die Elemente haben eine Ordnung. Ihre Lücken verraten, was noch zu finden ist.',
  },
  // ------------------------------------------------ Strom und Massenfertigung
  verbrennungsmotor: {
    n: 'Verbrennungsmotor',
    spur: 'Aus dem schwarzen Öl lässt sich etwas gewinnen, das im Zylinder explodiert.',
    da: 'Ein Motor, der mitfährt. Traktoren ersetzen Zugtiere, und die Felder brauchen nur noch wenige Hände.',
  },
  stromnetz: {
    n: 'Stromnetz',
    spur: 'Ein Generator speist zehn Lampen. Warum nicht tausend?',
    da: 'Kraft und Licht kommen aus der Leitung. Der Rauch bleibt am Kraftwerk.',
  },
  funk: {
    n: 'Funk',
    spur: 'Ein Funke im Nebenraum lässt einen zweiten springen, ganz ohne Draht.',
    da: 'Nachrichten brauchen keine Leitung mehr. Viele hören im selben Augenblick dasselbe.',
  },
  elektronenroehre: {
    n: 'Elektronenröhre',
    spur: 'Ein Gitter zwischen Glühdraht und Blech lenkt den Strom.',
    da: 'Ein schwaches Signal steuert ein starkes: Verstärker und Schalter in einem.',
  },
  'haber-bosch': {
    n: 'Kunstdünger',
    spur: 'Die Luft besteht vor allem aus Stickstoff, doch auf dem Feld fehlt er.',
    da: 'Unter Druck und Hitze wird Luft zu Dünger. Dasselbe Verfahren liefert Sprengstoff.',
  },
  fliessband: {
    n: 'Fließband',
    spur: 'Am schnellsten ist, wer nicht laufen muss.',
    da: 'Die Arbeit kommt zu den Menschen. Waren werden billig, die Handgriffe eintönig.',
  },
  quantenmechanik: {
    n: 'Quantenmechanik',
    spur: 'In Kristallen benehmen sich Elektronen, wie es keine Kugel täte.',
    da: 'Teilchen sind auch Wellen. Nun lässt sich berechnen, warum manche Stoffe Strom nur halb leiten.',
  },
  penicillin: {
    n: 'Antibiotika',
    spur: 'Rund um einen Schimmelfleck sind die Keime verschwunden.',
    da: 'Entzündungen verlieren ihren Schrecken, solange man das Mittel nicht verschwendet.',
  },
  // ------------------------------------------------ Silizium
  computer: {
    n: 'Computer',
    spur: 'Röhren schalten tausendmal schneller als jedes Relais.',
    da: 'Eine Maschine für jede Rechnung. Noch füllt sie einen Saal.',
  },
  czochralski: {
    n: 'Siliziumkristall',
    spur: 'Zieht man einen Kristall langsam aus der Schmelze, wächst er fast ohne Fehler.',
    da: 'Aus Sand wird ein Stoff, der reiner ist als fast alles, was Menschen je hergestellt haben.',
  },
  transistor: {
    n: 'Transistor',
    spur: 'Zwei feine Kontakte auf einem Kristall verstärken wie eine Röhre, aber ohne Glut.',
    da: 'Ein Schalter ohne Glas, ohne Hitze und ohne bewegte Teile.',
  },
  sonnenstrom: {
    n: 'Sonnen- und Windstrom',
    spur: 'Fällt Licht auf den Kristall, fließt Strom.',
    da: 'Strom ohne Rauch. Im Großen gebaut, gibt er der Luft Zeit, sich zu erholen.',
  },
  fotolithografie: {
    n: 'Fotolithografie',
    spur: 'Was eine Linse vergrößert, kann sie umgekehrt auch verkleinern.',
    da: 'Licht zeichnet feinere Muster als jede Hand. Der Druck kehrt zurück, tausendfach verkleinert.',
  },
  ic: {
    n: 'Mikrochip',
    spur: 'Warum Transistoren zersägen und wieder verlöten, wenn alle auf demselben Kristall entstehen?',
    da: 'Tausende Schalter auf einem Stück Silizium, kleiner als ein Fingernagel. Dasselbe Element steckte schon im ersten Feuerstein.',
  },
};

/** Abweichende Namen und Sätze je Tal */
export const KOENNEN_JE_WELT: Record<WeltId, Record<string, Partial<KoennenText>>> = {
  aue: {},
  savanne: {
    ackerbau: { n: 'Hirseanbau', spur: 'Wo im letzten Jahr Hirse verschüttet wurde, stehen jetzt Halme.' },
    hund: { spur: 'Ein herrenloser Hund folgt den Jägern und legt sich abends ans Feuer.' },
    schrift: { spur: 'Neben den Zahlzeichen im Lagerhaus taucht ein Zeichen für einen Laut auf.' },
  },
  kueste: {
    ackerbau: {
      n: 'Reisanbau',
      spur: 'In der feuchten Senke, wo Körner verloren gingen, steht jetzt Reis.',
      da: 'Reis steht gern im Wasser. Ein kleines Feld ernährt viele, verlangt aber viele Hände.',
    },
    schrift: { spur: 'Auf geröstetem Knochen steht neben den Sprüngen, was gefragt wurde.' },
    kalender: { spur: 'Stehen die sieben Sterne am Abend tief, dreht bald der Wind.' },
  },
  hochland: {
    ackerbau: {
      n: 'Mais und Kartoffel',
      spur: 'Neben dem alten Lagerplatz sprießen Knollen und Kolben, die jemand weggeworfen hat.',
      da: 'Knollen am kalten Hang, Mais im Tal: Jede Höhe hat ihre Pflanze.',
    },
    kerbstock: {
      n: 'Knotenschnüre',
      da: 'Ein Knoten je Korb. Zum ersten Mal steht eine Zahl außerhalb des Kopfes.',
    },
    schrift: { spur: 'Neben den Zahlzeichen auf dem Stein steht ein Kopf: der Name eines Herrschers.' },
    hund: { spur: 'Ein herrenloser Hund folgt den Jägern und legt sich abends ans Feuer.' },
    steinwerkzeug: { da: 'Obsidian, schwarzes Glas aus dem Vulkan. Seine Kanten sind schärfer als Stahl.' },
    viehhaltung: {
      spur: 'Gefangene Jungtiere werden zahm. Es sind Lamas, sie tragen, aber sie ziehen nicht.',
    },
  },
};
