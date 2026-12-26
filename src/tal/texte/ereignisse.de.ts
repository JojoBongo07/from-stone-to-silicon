import type { WeltId } from '../typen.ts';

/** Was ein Ereignistext wissen kann */
export interface Fuellung {
  /** Nachbar im Werfall und Wemfall, z. B. „die Passleute“, „den Passleuten“ */
  die: string;
  den: string;
  /** Fertigkeiten: Ziel des Ereignisses und zweite Möglichkeit */
  a: string;
  b: string;
  n: number;
  welt: WeltId;
}
export interface Echo {
  text: string;
  archiv?: string;
  quellen?: string[];
}
export interface EreignisText {
  titel: string;
  text: (f: Fuellung) => string;
  wahl: Record<string, { n: string | ((f: Fuellung) => string); t: string }>;
  /** Was in der wirklichen Geschichte geschah */
  echo: Echo | ((w: WeltId) => Echo);
}
const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const EREIGNIS_TEXT: Record<string, EreignisText> = {
  zuflucht: {
    titel: 'Zu wenige am Feuer',
    text: (f) =>
      `Nur noch ${f.n} Menschen. Für Jagd, Kinder und Alte reicht das kaum. Einen Tagesmarsch entfernt lagert eine andere kleine Gruppe, der es genauso geht.`,
    wahl: {
      anschliessen: {
        n: 'Zusammenlegen',
        t: 'Zwei Gruppen, ein Feuer. Man muss sich erst aneinander gewöhnen.',
      },
      allein: { n: 'Unter sich bleiben', t: 'Ihr hofft auf bessere Jahre. Immerhin erholt sich das Wild.' },
    },
    echo: {
      text: 'Das Erbgut aus den Gräbern von Sungir in Russland zeigt: Schon vor rund 34 000 Jahren fanden Menschen ihre Partner außerhalb der eigenen kleinen Gruppe.',
      quellen: ['sikora-2017'],
    },
  },
  duerre: {
    titel: 'Der Regen bleibt aus',
    text: () =>
      'Seit zwei Jahren ist der Himmel leer. Die Früchte bleiben klein, die Halme kurz, die Tiere ziehen fort.',
    wahl: {
      speicher: { n: 'Vorräte öffnen', t: 'Wer in guten Jahren zurückgelegt hat, übersteht die schlechten.' },
      saatgut: {
        n: 'Das Saatgut essen',
        t: 'Heute werden alle satt. Im nächsten Jahr bleiben die Felder halb leer.',
      },
      ziehen: {
        n: 'Ein Teil zieht fort',
        t: 'Einige Familien gehen zu Verwandten in feuchteres Land. Manche kommen nie zurück.',
      },
    },
    echo: {
      text: 'Um 2200 v. Chr. leerte sich die Stadt Tell Leilan im Norden Mesopotamiens. Harvey Weiss und sein Team machten eine lange Dürre dafür verantwortlich. Wie viel sie erklärt, wird bis heute diskutiert.',
      archiv: 'speicher',
      quellen: ['weiss-1993'],
    },
  },
  flut: {
    titel: 'Das Wasser kommt',
    text: () => 'Nach tagelangem Regen steht das Dorf im Wasser. Die untere Häuserreihe ist fort.',
    wahl: {
      hoeher: {
        n: 'Höher neu bauen',
        t: 'Es kostet eine Generation Arbeit. Dafür bleibt das Dorf künftig trocken.',
      },
      bleiben: {
        n: 'Am alten Platz bleiben',
        t: 'Der Schlamm macht die Felder fett. Die nächste Flut kommt trotzdem.',
      },
    },
    echo: {
      text: 'In Liangzhu im Delta des Jangtse bauten Menschen vor rund 5000 Jahren Dämme, die etwa hundert Quadratkilometer schützten. Teile davon halten noch heute Wasser zurück.',
      archiv: 'staudamm',
    },
  },
  fremde: {
    titel: 'Fremde am Rand des Tals',
    text: (f) =>
      `Eine müde Gruppe mit Kindern bittet um einen Platz. ${f.die ? `Sie sagt, sie sei mit ${f.den} verwandt.` : 'Niemand versteht ihre Sprache.'}`,
    wahl: {
      aufnehmen: {
        n: 'Aufnehmen',
        t: 'Am Anfang wird es eng. Doch sie bringen Handgriffe mit, die hier niemand kannte.',
      },
      weide: {
        n: 'Ihnen Jagdgründe überlassen',
        t: 'Sie bleiben Nachbarn. Das Wild muss nun für zwei Gruppen reichen.',
      },
      abweisen: { n: 'Abweisen', t: 'Sie ziehen weiter. Man wird es in der Ferne erzählen.' },
    },
    echo: {
      text: 'Vor 8000 bis 7000 Jahren tauchten in Deutschland, Ungarn und Spanien nah verwandte Bauerngruppen auf, deren Erbgut sich von dem der ansässigen Jäger deutlich unterschied. Der Ackerbau kam mit Menschen, nicht bloß als Idee.',
      archiv: 'ackerbau',
      quellen: ['haak-2015'],
    },
  },
  streit: {
    titel: 'Zwei Lager',
    text: () => 'Am Feuer sitzen die Leute in zwei Kreisen. Es geht um Land, um Erbe und um alte Kränkungen.',
    wahl: {
      fest: {
        n: 'Ein großes Fest geben',
        t: 'Drei Tage lang wird gegessen, getanzt und geredet. Danach grüßt man sich wieder.',
      },
      recht: {
        n: 'Regeln für alle festlegen',
        t: 'Was die Ältesten beschließen, gilt künftig für jeden, auch für sie selbst.',
      },
      trennen: {
        n: 'Auseinandergehen',
        t: 'Eine Gruppe zieht über den Hügel. Wer bleibt, versteht sich besser.',
      },
    },
    echo: {
      text: 'Die älteste erhaltene Gesetzessammlung stammt aus Ur, um 2100 v. Chr. Für viele Körperverletzungen verlangt sie Silber als Buße, keine Vergeltung.',
      archiv: 'stadt',
      quellen: ['roth-1997'],
    },
  },
  seuche: {
    titel: 'Eine Krankheit geht um',
    text: () => 'Zuerst fieberten die Kinder, dann ganze Häuser. Niemand weiß, woher es kommt.',
    wahl: {
      pflegen: {
        n: 'Die Kranken pflegen',
        t: 'Wasser, Wärme und Beistand retten viele. Auch manche Pflegende sterben.',
      },
      absondern: {
        n: 'Kranke und Reisende absondern',
        t: 'Es trifft weniger Häuser. Dafür steht der Handel still, und die Einsamkeit ist groß.',
      },
      weiter: {
        n: 'Weitermachen wie bisher',
        t: 'Die Krankheit geht von Haus zu Haus, bis niemand mehr da ist, den sie noch nicht hatte.',
      },
    },
    echo: {
      text: 'Ragusa, das heutige Dubrovnik, ließ Reisende aus Pestgebieten ab 1377 dreißig Tage vor der Stadt warten. Später wurden vierzig daraus, venezianisch „quaranta“: die Quarantäne.',
      archiv: 'krankenhaus',
      quellen: ['blazina-2015'],
    },
  },
  wald: {
    titel: 'Der Weg zum Holz wird lang',
    text: () =>
      'Für eine Ofenfüllung geht man jetzt einen halben Tag. An den kahlen Hängen spült der Regen die Erde fort.',
    wahl: {
      schonen: {
        n: 'Nur schlagen, was nachwächst',
        t: 'Jeder Hang bekommt seine Schonzeit. Holz wird teurer, aber es wird immer welches geben.',
      },
      pflanzen: { n: 'Bäume pflanzen', t: 'Wer sie setzt, wird nicht mehr in ihrem Schatten sitzen.' },
      weiter: { n: 'Weiter schlagen', t: 'Die Öfen brennen. Der Bach wird braun.' },
    },
    echo: {
      text: '1713 forderte der sächsische Oberberghauptmann Hans Carl von Carlowitz eine „nachhaltende Nutzung“ des Waldes. Die Schmelzhütten im Erzgebirge verbrauchten mehr Holz, als nachwuchs. Daher stammt das Wort Nachhaltigkeit.',
      archiv: 'kokshochofen',
      quellen: ['bauchmueller-2014'],
    },
  },
  salz: {
    titel: 'Weiße Krusten',
    text: () => 'Auf den bewässerten Feldern glitzert morgens Salz. Das Korn steht dünn.',
    wahl: {
      graeben: {
        n: 'Gräben zum Ablaufen ziehen',
        t: 'Nun läuft das Wasser auch wieder ab und nimmt das Salz mit.',
      },
      brache: {
        n: 'Felder ruhen lassen',
        t: 'Der Boden trocknet tief aus, das Salz sinkt. Zwei Generationen lang ist das Brot knapp.',
      },
      gerste: {
        n: 'Salzfeste Sorten säen',
        t: 'Die zähen Pflanzen bringen weniger, vertragen aber mehr. Das Salz bleibt.',
      },
    },
    echo: {
      text: 'Im Süden Mesopotamiens verdrängte die salzfestere Gerste nach und nach den Weizen. Thorkild Jacobsen und Robert Adams machten 1958 versalzte Böden für den Niedergang der Städte mitverantwortlich. Marvin Powell hielt die Belege für zu schwach.',
      archiv: 'bewaesserung',
      quellen: ['jacobsen-1958', 'powell-1985'],
    },
  },
  letzte: {
    titel: 'Die Letzte, die es kann',
    text: (f) => `${f.a}: Nur eine alte Frau beherrscht es noch. Sie fragt, ob es jemand lernen möchte.`,
    wahl: {
      lehrling: { n: 'Ihr Lehrlinge schicken', t: 'Drei Junge sehen ihr ein Jahr lang auf die Finger.' },
      aufschreiben: {
        n: 'Aufschreiben lassen',
        t: 'Die Schrift bewahrt die Worte. Die Handgriffe muss sich später jemand neu erarbeiten.',
      },
      gehen: { n: 'Es gehen lassen', t: 'Man kommt auch ohne aus. Vorerst.' },
    },
    echo: {
      text: 'Auf Tasmanien verschwanden vor rund 3500 Jahren Werkzeuge aus Knochen aus den Fundschichten. Joseph Henrich erklärte das 2004 damit, dass eine kleine, abgeschnittene Bevölkerung Können leichter verliert. Krist Vaesen und andere widersprachen 2016. Dieses Spiel folgt Henrichs Idee, sie ist nicht bewiesen.',
      quellen: ['henrich-2004', 'vaesen-2016'],
    },
  },
  geheimnis: {
    titel: 'Hinter verschlossener Tür',
    text: (f) =>
      `${f.a}: Die Leute an den Öfen wollen ihr Wissen für sich behalten und verlangen dafür einen eigenen Rang.`,
    wahl: {
      oeffnen: { n: 'Alle dürfen es lernen', t: 'Bald brennen an vielen Orten Öfen. Auch Fremde sehen zu.' },
      hueten: {
        n: 'Das Geheimnis schützen',
        t: 'Die Ware wird begehrter. Aber es kennen sie nur wenige, und die werden alt.',
      },
    },
    echo: {
      text: 'Europas Werkstätten versuchten jahrhundertelang, chinesisches Porzellan nachzumachen. In Sachsen gelang es 1708.',
      archiv: 'porzellan',
    },
  },
  monument: {
    titel: 'Ein Zeichen für alle',
    text: () =>
      'Einige schlagen vor, große Steine aufzurichten, dort, wo sich alle treffen. Satt macht das niemanden.',
    wahl: {
      bauen: {
        n: 'Steine aufrichten',
        t: 'Alle ziehen am selben Seil. Noch die Enkel zeigen auf „ihren“ Stein.',
      },
      fest: { n: 'Lieber ein Fest feiern', t: 'Es ist schnell vorbei und wird lange erzählt.' },
      nein: {
        n: 'Dafür ist keine Zeit',
        t: 'Die Arbeit geht vor. Manche hätten sich mehr gewünscht als Arbeit.',
      },
    },
    echo: {
      text: 'Am Göbekli Tepe in der Türkei richteten Menschen um 9500 v. Chr. tonnenschwere Pfeiler auf, bevor sie Felder bestellten.',
      archiv: 'goebekli',
    },
  },
  ueberfall: {
    titel: 'Bewaffnete am Talrand',
    text: (f) =>
      `${gross(f.die || 'die Fremden')} kommen diesmal nicht zum Tauschen. Sie wollen Korn und Vieh.`,
    wahl: {
      wehren: { n: 'Sich wehren', t: 'Das Tal hält stand. An den Gräbern stehen beide Seiten.' },
      tribut: { n: 'Abgaben zahlen', t: 'Der Frieden kostet Korn und ein Stück Stolz.' },
      buendnis: {
        n: 'Ein Bündnis aushandeln',
        t: 'Boten gehen hin und her. Am Ende stehen Hochzeiten und gemeinsame Regeln.',
      },
    },
    echo: {
      text: 'In Talheim am Neckar lagen mindestens 34 Menschen in einer Grube, erschlagen vor rund 7000 Jahren. Tödliche Gewalt zwischen Gruppen gab es schon unter den ersten Bauern Mitteleuropas.',
      quellen: ['wahl-2012'],
    },
  },
  brand: {
    titel: 'Feuer in den Gassen',
    text: () =>
      'Ein Funke, ein trockener Wind, und eine ganze Häuserzeile brennt. Holz und Stroh geben gute Nahrung für Flammen.',
    wahl: {
      stein: {
        n: 'In Stein und Ziegel neu bauen',
        t: 'Es dauert länger. Dafür springt das Feuer nicht mehr von Dach zu Dach.',
      },
      holz: { n: 'Rasch in Holz aufbauen', t: 'Nach wenigen Wochen haben alle wieder ein Dach.' },
    },
    echo: {
      text: 'Nach dem Großen Brand von 1666 schrieb ein Gesetz in London für Außenwände Ziegel oder Stein vor.',
      archiv: 'lehmziegel',
      quellen: ['london-1666'],
    },
  },
  kornmacht: {
    titel: 'Wem gehört das Korn?',
    text: () =>
      'Die Speicher sind voll, und wer sie bewacht, gibt den Ton an. Einige haben mehr, viele haben weniger.',
    wahl: {
      teilen: { n: 'Alles gleich verteilen', t: 'Ein Teil des Vorrats ist weg, die Ruhe kehrt zurück.' },
      verwalten: {
        n: 'Verwalter zählen lassen',
        t: 'Was eingeht und was ausgeht, wird festgehalten. Aus Zeichen für Körbe werden allmählich Zeichen für alles.',
      },
      lassen: {
        n: 'Die Reichen gewähren lassen',
        t: 'Sie bauen Werkstätten und große Häuser. Der Neid wächst mit.',
      },
    },
    echo: {
      text: 'Die ältesten Tontafeln aus Uruk sind Buchhaltung: Gerste, Bier, Rationen. Auf einigen steht „Kuschim“, vielleicht der älteste überlieferte Name eines Menschen, vielleicht nur ein Amt.',
      archiv: 'keilschrift',
    },
  },
  handelsbruch: {
    titel: 'Die Träger bleiben aus',
    text: (f) =>
      `Bei ${f.den || 'den Nachbarn'} herrschen Hunger und Unruhe. Die Waren, die sonst zu dieser Zeit im Jahr kamen, bleiben aus.`,
    wahl: {
      helfen: { n: 'Korn hinüberschicken', t: 'Es wird euch fehlen. Sie werden es nicht vergessen.' },
      ersatz: {
        n: 'Selbst Ersatz suchen',
        t: 'Wer nicht mehr tauschen kann, probiert aus, was der eigene Boden hergibt.',
      },
      warten: { n: 'Abwarten', t: 'Irgendwann werden die Wege wieder sicher sein.' },
    },
    echo: {
      text: 'Um 1200 v. Chr. zerrissen im östlichen Mittelmeer die Netze, über die Zinn und Kupfer kamen. Mehrere Palastreiche gingen unter. Über die Gründe wird gestritten.',
      archiv: 'bronze',
      quellen: ['cline-2014'],
    },
  },
  vulkan: {
    titel: 'Fahle Sonne',
    text: (f) =>
      `Die Sonne steht wie hinter Milchglas. ${f.welt === 'savanne' ? 'Der Regen kommt spät und bleibt schwach.' : 'Es friert zur Zeit der Blüte.'} Weit weg muss ein Berg zerborsten sein.`,
    wahl: {
      teilen: {
        n: 'Vorräte mit Nachbarn teilen',
        t: 'Alle rücken enger zusammen. Gehungert wird überall gleich.',
      },
      horten: {
        n: 'Die eigenen Speicher bewachen',
        t: 'Eure Kinder werden satt. Vor dem Tor stehen andere Kinder.',
      },
      wild: {
        n: 'In die Wälder ausschwärmen',
        t: 'Rinde, Wurzeln, das letzte Wild. Der Wald braucht lange, bis er sich erholt.',
      },
    },
    echo: {
      text: '1815 brach auf der Insel Sumbawa der Tambora aus. Im Jahr darauf fiel in Teilen Europas und Nordamerikas der Sommer aus, Ernten verdarben, Menschen hungerten.',
      quellen: ['oppenheimer-2003'],
    },
  },
  kornpest: {
    titel: 'Schwarze Blätter',
    text: () => 'Auf allen Feldern steht dieselbe Sorte, und auf allen Feldern fault sie.',
    wahl: {
      sorten: {
        n: 'Viele Sorten nebeneinander',
        t: 'Sie reifen ungleich und machen mehr Arbeit. Doch nie wieder werden alle zugleich krank.',
      },
      neu: { n: 'Neues Saatgut eintauschen', t: 'Die neue Sorte trägt gut. Es ist wieder nur eine.' },
    },
    echo: {
      text: 'In den 1840er Jahren lebten in Irland Millionen Menschen fast nur von Kartoffeln. Ein einziger Stamm der Krautfäule vernichtete die Ernten. Rund eine Million Menschen starb, eine weitere Million wanderte aus.',
      archiv: 'kartoffel',
      quellen: ['yoshida-2013'],
    },
  },
  fund: {
    titel: 'Etwas liegen gelassen',
    text: (f) =>
      `Am Morgen sieht es anders aus als am Abend. Jemand meint, das könnte bei „${f.a}“ helfen${f.b ? `, jemand anderes denkt an „${f.b}“` : ''}.`,
    wahl: {
      erste: { n: (f) => `Für „${f.a}“ nutzen`, t: 'Ein Zufall spart viele Versuche, wenn jemand hinsieht.' },
      zweite: {
        n: (f) => `Für „${f.b}“ nutzen`,
        t: 'Ein Zufall spart viele Versuche, wenn jemand hinsieht.',
      },
      spiel: { n: 'Den Kindern überlassen', t: 'Es wird ein beliebtes Spiel daraus.' },
    },
    echo: {
      text: '1928 bemerkte Alexander Fleming, dass in einer liegen gebliebenen Schale rund um einen Schimmelfleck die Bakterien verschwunden waren.',
      archiv: 'penicillin',
    },
  },
  alte: {
    titel: 'Die Alten schütteln den Kopf',
    text: () =>
      '„So haben wir es immer gemacht“, sagen sie. Die vielen neuen Versuche sind ihnen nicht geheuer.',
    wahl: {
      achten: { n: 'Eine Weile innehalten', t: 'Man hört zu. Einiges von dem, was sie sagen, stimmt sogar.' },
      wagen: {
        n: 'Trotzdem weiter versuchen',
        t: 'Die Jungen sind Feuer und Flamme, am Feuer der Alten bleibt es still.',
      },
    },
    echo: {
      text: 'Bei Platon warnt Sokrates vor der Schrift: Sie bringe das Vergessen, weil man sich auf Zeichen verlasse statt auf das eigene Gedächtnis. Wir wissen davon, weil Platon es aufgeschrieben hat.',
      archiv: 'alphabet',
      quellen: ['moore-2012'],
    },
  },
  ruine: {
    titel: 'Unter dem Gras',
    text: (f) =>
      `Beim Graben stoßen Kinder auf eine verschüttete Werkstatt. ${f.a}: Hier konnte man das einmal.`,
    wahl: {
      graben: {
        n: 'Weitergraben und nachmachen',
        t: 'Aus Scherben und Abfall lässt sich erstaunlich viel ablesen.',
      },
      lassen: { n: 'Den Ort ruhen lassen', t: 'Man erzählt sich, dort hätten Riesen gewohnt.' },
    },
    echo: {
      text: 'Römischer Beton trug Kuppeln und Hafenmauern. Nach dem Ende Westroms ging das Rezept weitgehend verloren. Erst im 18. Jahrhundert suchte man wieder systematisch danach.',
      archiv: 'beton',
    },
  },
  archivbrand: {
    titel: 'Das Haus der Schriften brennt',
    text: () =>
      'Die Schreiber werfen aus den Fenstern, was sie tragen können. Vieles gab es nur ein einziges Mal.',
    wahl: {
      kopieren: {
        n: 'Retten und künftig abschreiben',
        t: 'Von jeder Schrift liegt bald eine zweite an einem anderen Ort.',
      },
      muendlich: {
        n: 'Auf das Gedächtnis vertrauen',
        t: 'Die Alten sprechen vor, die Jungen sprechen nach. Lücken bleiben.',
      },
    },
    echo: {
      text: 'Von den Büchern der Maya sind nur vier erhalten. 1562 ließ der Franziskaner Diego de Landa in Maní nach eigener Zählung 27 davon verbrennen.',
      archiv: 'maya-schrift',
    },
  },
  zugtiere: {
    titel: 'Große Tiere',
    text: (f) =>
      `${gross(f.die || 'die Händler')} führen Tiere mit, die schwerer sind als zwei Menschen und Lasten ziehen. Sie bieten einige zur Zucht an.${f.welt === 'hochland' ? ' Einige der Fremden husten.' : ''}`,
    wahl: {
      tauschen: {
        n: 'Zuchttiere eintauschen',
        t: 'Ein ganzer Speicher voll Korn für ein paar Tiere. Bald ziehen ihre Kälber die ersten Lasten.',
      },
      ablehnen: { n: 'Ablehnen', t: 'Es ging immer ohne. Die Händler ziehen weiter.' },
    },
    echo: (w) =>
      w === 'hochland'
        ? {
            text: 'Mit Pferden und Rindern kamen ab 1492 auch Pocken und Masern nach Amerika. Nach einer Schätzung starben im folgenden Jahrhundert neun von zehn Menschen. Genaue Zahlen kennt niemand.',
            archiv: 'kolumbus-austausch',
            quellen: ['koch-2019'],
          }
        : w === 'savanne'
          ? {
              text: 'In weiten Teilen des tropischen Afrika überträgt die Tsetsefliege eine Krankheit, an der Rinder und Pferde sterben. Pflug und Wagen fehlten dort nicht aus Mangel an Einfällen, sondern an gesunden Zugtieren.',
              archiv: 'viehhaltung',
              quellen: ['alsan-2015'],
            }
          : {
              text: 'Pferde gab es in Japan ursprünglich nicht. Im 5. Jahrhundert kamen sie über die Koreanische Halbinsel, zusammen mit Leuten, die sie züchten und reiten konnten.',
              archiv: 'pferd',
              quellen: ['sasaki-2018'],
            },
  },
  maschinensturm: {
    titel: 'Zerschlagene Maschinen',
    text: () =>
      'Nachts brechen Weberinnen und Weber in die Fabrik ein. Die neuen Maschinen drücken ihre Löhne.',
    wahl: {
      schulen: {
        n: 'Umschulen und Löhne sichern',
        t: 'Wer das alte Handwerk kennt, versteht auch die Maschine am schnellsten.',
      },
      kuerzer: {
        n: 'Den Arbeitstag verkürzen',
        t: 'Es wird weniger produziert. Die Leute sind weniger krank und lernen am Abend.',
      },
      haerte: {
        n: 'Die Fabrik bewachen lassen',
        t: 'Die Maschinen laufen wieder. Vor dem Tor bleibt es still, zu still.',
      },
    },
    echo: {
      text: 'Ab 1811 zerschlugen in England Textilarbeiter, die sich auf einen Ned Ludd beriefen, neue Maschinen. 1812 machte das Parlament daraus ein Verbrechen, auf das der Tod stand.',
      archiv: 'spinnmaschine',
      quellen: ['na-luddites'],
    },
  },
  rauch: {
    titel: 'Schwarzer Himmel',
    text: () => 'Wäsche wird im Freien grau, und an windstillen Tagen husten ganze Straßen.',
    wahl: {
      umbauen: {
        n: 'Anlagen umbauen',
        t: 'Filter, bessere Öfen, kurze Wege. Nach einer Weile sieht man wieder den Berg.',
      },
      schornstein: {
        n: 'Höhere Schornsteine bauen',
        t: 'Hier wird die Luft besser. Nun husten die Nachbarn.',
      },
      aushalten: { n: 'Hinnehmen', t: '„Rauch heißt Arbeit“, sagen manche. Die Ärzte sagen etwas anderes.' },
    },
    echo: {
      text: 'Im Dezember 1952 lag fünf Tage lang Kohlerauch über London. Eine Nachrechnung von 2001 kommt auf rund 12 000 zusätzliche Tote bis Februar.',
      archiv: 'stromnetz',
      quellen: ['bell-2001'],
    },
  },
  impfen: {
    titel: 'Der Stich in den Arm',
    text: () => 'Die Impfung schützt, doch viele fürchten sich davor. Gerüchte gehen um.',
    wahl: {
      erklaeren: {
        n: 'Von Haus zu Haus erklären',
        t: 'Es dauert lange. Danach kommen die meisten von selbst.',
      },
      pflicht: { n: 'Zur Pflicht machen', t: 'Die Krankheit weicht rasch. Der Ärger bleibt.' },
      jeder: {
        n: 'Allen selbst überlassen',
        t: 'Manche lassen sich impfen, manche nicht. Die Krankheit findet weiter Wege.',
      },
    },
    echo: {
      text: 'Boston 1721: Von den gegen Pocken Eingeimpften starben gut zwei Prozent, von den natürlich Erkrankten rund vierzehn. Es war ein früher Vergleich mit Zahlen.',
      archiv: 'variolation',
    },
  },
  klima: {
    titel: 'Es wird wärmer',
    text: () =>
      'Die Messreihen lassen keinen Zweifel: Was aus den Schornsteinen kam, hält die Wärme fest. Der Regen kommt nicht mehr, wenn er soll.',
    wahl: {
      umbau: {
        n: 'Andere Energie entwickeln',
        t: 'Eine ganze Generation arbeitet daran, Strom ohne Rauch zu gewinnen.',
      },
      sparen: {
        n: 'Weniger verbrauchen',
        t: 'Kleinere Motoren, wärmere Wände. Es geht langsamer voran, und die Luft wird klarer.',
      },
      weiter: { n: 'Weiter wie bisher', t: 'Die Rechnung geht an die Enkel.' },
    },
    echo: {
      text: 'Svante Arrhenius berechnete schon 1896, dass Kohlendioxid die Erde erwärmt. Seit 1958 wird es laufend gemessen. Damals waren es 315 Teilchen auf eine Million, heute sind es über 425.',
      archiv: 'klimaforschung',
    },
  },
  waffen: {
    titel: 'Eine große Bestellung',
    text: (f) =>
      `${gross(f.die || 'die Nachbarn')} möchten Klingen und Pulver kaufen, sehr viel davon. Wofür, sagen sie nicht.`,
    wahl: {
      liefern: {
        n: 'Liefern',
        t: 'Die Werkstätten haben zu tun. Bald darauf steigt in der Ferne Rauch auf.',
      },
      verweigern: { n: 'Ablehnen', t: 'Sie sind verstimmt und kaufen anderswo.' },
      vermitteln: {
        n: 'Zwischen den Nachbarn vermitteln',
        t: 'Es werden viele Gespräche und wenige Klingen.',
      },
    },
    echo: {
      text: 'Daoistische Alchemisten suchten ein Lebenselixier und fanden Schießpulver. 1044 stand es mit genauen Mengen in einem chinesischen Militärhandbuch.',
      archiv: 'schiesspulver',
    },
  },
  lieferkette: {
    titel: 'Ein Teil fehlt',
    text: () =>
      'Für die feinsten Muster braucht ihr Glas, Chemie und Maschinen, die kein Tal allein herstellt.',
    wahl: {
      reisen: {
        n: 'Zu allen Nachbarn reisen',
        t: 'Jeder kann etwas, das den anderen fehlt. Man muss sie nur an einen Tisch bringen.',
      },
      allein: { n: 'Alles selbst versuchen', t: 'Es ist lehrreich. Schnell ist es nicht.' },
    },
    echo: {
      text: 'Die Maschinen für die feinsten Chips baut heute eine einzige Firma in den Niederlanden, mit Optik aus Oberkochen und Lasern aus Ditzingen.',
      archiv: 'euv',
    },
  },
};
