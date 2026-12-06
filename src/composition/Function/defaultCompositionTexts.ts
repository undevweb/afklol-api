/* eslint-disable max-len -- textes éditoriaux : une phrase par ligne */
import { LocaleEnum } from '../../champion/Enum/LocaleEnum';
import { DefaultComposition, DefaultCompositionText } from './defaultCompositions';

/** Les textes espagnols, italiens et allemands des compositions fournies (le français et l'anglais sont dans `defaultCompositions.ts`). */
export const EXTRA_COMPOSITION_TEXTS: Record<string, Partial<Record<LocaleEnum, DefaultCompositionText>>> = {
  'team-yordle': {
    es: {
      name: 'Equipo Yordle',
      plan: 'Cinco campeones diminutos, un equipo enorme: Lulu protege a Tristana mientras Veigar y Kled castigan a quien se acerque. Aguantad las líneas, acumulad ventaja y rematad las peleas en grupo.',
      strengths: [
        'Lulu y Poppy hacen que el carry de la línea inferior sea muy difícil de alcanzar.',
        'El daño explosivo de Veigar y Tristana derrite a los objetivos aislados.',
        'Un equipo móvil en combate gracias a los saltos de Tristana y a la carga de Kled.',
      ],
      weaknesses: [
        'Poco control de masas a distancia contra equipos que se quedan lejos.',
        'Veigar y Kled dependen mucho de la ventaja al inicio de la partida.',
        'Vidas medias: un equipo que inicie primero puede aplastaros.',
      ],
    },
    it: {
      name: 'Squadra Yordle',
      plan: 'Cinque piccoli campioni, una grande squadra: Lulu protegge Tristana mentre Veigar e Kled puniscono chiunque si avvicini. Tenete le linee, accumulate vantaggio e chiudete gli scontri di gruppo.',
      strengths: [
        'Lulu e Poppy rendono il carry della corsia inferiore molto difficile da raggiungere.',
        'Il danno esplosivo di Veigar e Tristana scioglie i bersagli isolati.',
        'Una squadra mobile negli scontri grazie ai salti di Tristana e alla carica di Kled.',
      ],
      weaknesses: [
        'Poco controllo a distanza contro le squadre che restano lontane.',
        'Veigar e Kled dipendono molto dal vantaggio a inizio partita.',
        'Punti vita medi: una squadra che ingaggia per prima può schiacciarvi.',
      ],
    },
    de: {
      name: 'Team Yordle',
      plan: 'Fünf winzige Champions, ein großes Team: Lulu beschützt Tristana, während Veigar und Kled jeden bestrafen, der zu nah kommt. Haltet die Lanes, baut einen Vorsprung auf und beendet die Gruppenkämpfe.',
      strengths: [
        'Lulu und Poppy machen den Carry der unteren Lane schwer erreichbar.',
        'Der Burst-Schaden von Veigar und Tristana lässt isolierte Ziele schmelzen.',
        'Ein beweglicher Kampftrupp dank Tristanas Sprüngen und Kleds Sturmangriff.',
      ],
      weaknesses: [
        'Wenig Gruppenkontrolle auf Distanz gegen Teams, die Abstand halten.',
        'Veigar und Kled hängen stark von einem frühen Vorsprung ab.',
        'Durchschnittliche Lebenspunkte: Ein Team, das zuerst angreift, kann euch überrollen.',
      ],
    },
  },
  'team-demacia': {
    es: {
      name: 'Equipo Demacia',
      plan: 'Un equipo de honor: Garen y Xin Zhao se lanzan al cuerpo a cuerpo mientras Lux y Sona los apoyan a distancia. Vayne termina las peleas atravesando a los tanques enemigos.',
      strengths: [
        'Un inicio sólido con Xin Zhao, y escudos de Sona y Lux.',
        'Buen equilibrio entre daño físico (Vayne, Garen) y mágico (Lux).',
        'Un plan simple y eficaz: todos saben qué hacer.',
      ],
      weaknesses: [
        'Poca movilidad: los equipos que huyen o hostigan os desgastan.',
        'Vayne y Sona son frágiles si el inicio falla.',
      ],
    },
    it: {
      name: 'Squadra Demacia',
      plan: 'Una squadra d’onore: Garen e Xin Zhao ingaggiano in mischia mentre Lux e Sona li sostengono da lontano. Vayne chiude gli scontri trapassando i tank nemici.',
      strengths: [
        'Un ingaggio solido con Xin Zhao, e scudi di Sona e Lux.',
        'Buon equilibrio tra danno fisico (Vayne, Garen) e magico (Lux).',
        'Un piano semplice ed efficace: tutti sanno cosa fare.',
      ],
      weaknesses: [
        'Poca mobilità: le squadre che fuggono o vi logorano da lontano vi consumano.',
        'Vayne e Sona sono fragili se l’ingaggio fallisce.',
      ],
    },
    de: {
      name: 'Team Demacia',
      plan: 'Ein Team der Ehre: Garen und Xin Zhao stürzen sich in den Nahkampf, während Lux und Sona aus der Distanz unterstützen. Vayne beendet die Kämpfe, indem sie sich durch gegnerische Tanks schneidet.',
      strengths: [
        'Ein solider Angriff mit Xin Zhao sowie Schilde von Sona und Lux.',
        'Gute Mischung aus physischem (Vayne, Garen) und magischem Schaden (Lux).',
        'Ein einfacher, wirksamer Plan: Jeder weiß, was zu tun ist.',
      ],
      weaknesses: [
        'Wenig Beweglichkeit: Teams, die fliehen oder euch bedrängen, zermürben euch.',
        'Vayne und Sona sind verwundbar, wenn der Angriff scheitert.',
      ],
    },
  },
  'team-noxus': {
    es: {
      name: 'Equipo Noxus',
      plan: 'La fuerza ante todo: tomad ventaja pronto con Draven, Briar y LeBlanc, y dejad que Rell y Darius bloqueen las peleas. Cada duelo ganado debe alimentar el siguiente ataque.',
      strengths: [
        'Mucha presión temprana en todas las líneas.',
        'Rell y Darius sujetan al objetivo para que Draven y LeBlanc lo rematen.',
        'Un estilo agresivo que premia tomar la iniciativa.',
      ],
      weaknesses: [
        'Una partida perdida al principio es muy difícil de remontar.',
        'Poca curación y pocos escudos: las peleas largas os cuestan caro.',
        'Los equipos que evitan el cuerpo a cuerpo neutralizan a Darius y Briar.',
      ],
    },
    it: {
      name: 'Squadra Noxus',
      plan: 'La forza prima di tutto: prendete vantaggio presto con Draven, Briar e LeBlanc, poi lasciate che Rell e Darius blocchino gli scontri. Ogni duello vinto deve alimentare l’attacco successivo.',
      strengths: [
        'Forte pressione iniziale in ogni corsia.',
        'Rell e Darius trattengono il bersaglio perché Draven e LeBlanc lo finiscano.',
        'Uno stile aggressivo che premia chi prende l’iniziativa.',
      ],
      weaknesses: [
        'Una partita persa all’inizio è molto difficile da ribaltare.',
        'Poche cure e pochi scudi: gli scontri lunghi vi costano cari.',
        'Le squadre che evitano la mischia neutralizzano Darius e Briar.',
      ],
    },
    de: {
      name: 'Team Noxus',
      plan: 'Stärke vor allem: Sichert euch früh einen Vorsprung mit Draven, Briar und LeBlanc und lasst Rell und Darius die Kämpfe festnageln. Jedes gewonnene Duell soll den nächsten Angriff speisen.',
      strengths: [
        'Starker Druck in allen Lanes von Beginn an.',
        'Rell und Darius halten das Ziel fest, damit Draven und LeBlanc es erledigen können.',
        'Ein aggressiver Stil, der die Initiative belohnt.',
      ],
      weaknesses: [
        'Ein früh verlorenes Spiel lässt sich nur schwer drehen.',
        'Wenig Heilung und kaum Schilde: Lange Kämpfe kosten euch viel.',
        'Teams, die den Nahkampf meiden, neutralisieren Darius und Briar.',
      ],
    },
  },
  'team-freljord': {
    es: {
      name: 'Equipo Freljord',
      plan: 'La ventisca ante todo: ralentizad e inmovilizad al equipo rival con Ashe, Anivia y Ornn, y dejad que Volibear y Braum hagan el trabajo cuerpo a cuerpo. Vuestra fuerza es el control de zona.',
      strengths: [
        'Muchas ralentizaciones y aturdimientos: el enemigo no puede huir.',
        'Braum, Ornn y Volibear forman un muro muy resistente.',
        'Anivia y Ashe controlan los pasillos y defienden bien los objetivos.',
      ],
      weaknesses: [
        'Anivia y Ashe son vulnerables a los asaltantes.',
        'Poca movilidad para alcanzar a un equipo que os evita.',
      ],
    },
    it: {
      name: 'Squadra Freljord',
      plan: 'La bufera prima di tutto: rallentate e bloccate la squadra nemica con Ashe, Anivia e Ornn, poi lasciate che Volibear e Braum facciano il lavoro in mischia. La vostra forza è il controllo dell’area.',
      strengths: [
        'Moltissimi rallentamenti e stordimenti: il nemico non può scappare.',
        'Braum, Ornn e Volibear formano un muro molto resistente.',
        'Anivia e Ashe controllano i passaggi obbligati e difendono bene gli obiettivi.',
      ],
      weaknesses: [
        'Anivia e Ashe sono vulnerabili agli assaltatori.',
        'Poca mobilità per raggiungere una squadra che vi evita.',
      ],
    },
    de: {
      name: 'Team Freljord',
      plan: 'Zuerst der Blizzard: Verlangsamt und fesselt das gegnerische Team mit Ashe, Anivia und Ornn und lasst Volibear und Braum die Arbeit im Nahkampf erledigen. Eure Stärke ist die Raumkontrolle.',
      strengths: [
        'Jede Menge Verlangsamungen und Betäubungen: Der Gegner kann nicht fliehen.',
        'Braum, Ornn und Volibear bilden eine sehr robuste Mauer.',
        'Anivia und Ashe kontrollieren Engstellen und verteidigen Ziele gut.',
      ],
      weaknesses: [
        'Anivia und Ashe sind anfällig gegen Angreifer, die sich hineinstürzen.',
        'Wenig Beweglichkeit, um ein Team einzuholen, das euch ausweicht.',
      ],
    },
  },
  'team-ionia': {
    es: {
      name: 'Equipo Jonia',
      plan: 'Equilibrio y fluidez: Lee Sin e Irelia abren las peleas, Ahri encadena capturas, Jhin y Karma garantizan el daño a distancia. Buscad peleas rápidas en las que todos tengan su turno.',
      strengths: [
        'Mucha movilidad y herramientas de escaramuza.',
        'Karma acelera y protege al equipo durante los inicios.',
        'Amenazas variadas: el enemigo tiene muchas cosas que vigilar a la vez.',
      ],
      weaknesses: [
        'Poca vida: un mal inicio sale caro.',
        'Los equipos con más tanques y curación os desgastan poco a poco.',
      ],
    },
    it: {
      name: 'Squadra Ionia',
      plan: 'Equilibrio e fluidità: Lee Sin e Irelia aprono gli scontri, Ahri concatena le catture, Jhin e Karma garantiscono il danno a distanza. Cercate scontri rapidi in cui ognuno ha il suo turno.',
      strengths: [
        'Molta mobilità e strumenti da schermaglia.',
        'Karma accelera e protegge la squadra durante gli ingaggi.',
        'Minacce varie: il nemico ha molte cose da tenere d’occhio contemporaneamente.',
      ],
      weaknesses: [
        'Pochi punti vita: un cattivo ingaggio costa caro.',
        'Le squadre con più tank e cure vi logorano lentamente.',
      ],
    },
    de: {
      name: 'Team Ionia',
      plan: 'Balance und Fluss: Lee Sin und Irelia eröffnen die Kämpfe, Ahri verkettet Fänge, Jhin und Karma sorgen für Schaden aus der Distanz. Sucht schnelle Kämpfe, in denen jeder an die Reihe kommt.',
      strengths: [
        'Viel Beweglichkeit und Werkzeuge für Scharmützel.',
        'Karma beschleunigt und schützt das Team bei Angriffen.',
        'Vielfältige Bedrohungen: Der Gegner muss auf vieles gleichzeitig achten.',
      ],
      weaknesses: [
        'Geringe Lebenspunkte: Ein schlechter Angriff kommt teuer zu stehen.',
        'Teams mit mehr Tanks und Heilung zermürben euch langsam.',
      ],
    },
  },
  'team-shurima': {
    es: {
      name: 'Equipo Shurima',
      plan: 'El desierto avanza con paciencia: Azir, Xerath y Sivir reinan a distancia mientras Amumu y Renekton protegen la línea. Jugad al asedio y a las peleas por objetivos.',
      strengths: [
        'Dos magos de asedio (Azir, Xerath) y Sivir infligen daño en área a larga distancia.',
        'Amumu aporta un inicio de equipo muy potente.',
        'Sivir da velocidad a todo el equipo para iniciar o retirarse.',
      ],
      weaknesses: [
        'Xerath de soporte es una apuesta: frágil si lo atrapan.',
        'Pocas herramientas de inicio rápido aparte de Amumu.',
      ],
    },
    it: {
      name: 'Squadra Shurima',
      plan: 'Il deserto avanza con pazienza: Azir, Xerath e Sivir dominano da lontano mentre Amumu e Renekton proteggono la linea. Giocate per gli assedi e gli scontri per gli obiettivi.',
      strengths: [
        'Due maghi d’assedio (Azir, Xerath) e Sivir infliggono danno ad area a lungo raggio.',
        'Amumu porta un ingaggio di squadra molto forte.',
        'Sivir dà velocità a tutta la squadra per ingaggiare o disimpegnarsi.',
      ],
      weaknesses: [
        'Xerath da supporto è una scommessa: fragile se catturato.',
        'Pochi strumenti di ingaggio rapido oltre ad Amumu.',
      ],
    },
    de: {
      name: 'Team Shurima',
      plan: 'Die Wüste rückt geduldig vor: Azir, Xerath und Sivir herrschen aus der Distanz, während Amumu und Renekton die Linie schützen. Spielt auf Belagerungen und Kämpfe um Ziele.',
      strengths: [
        'Zwei Belagerungsmagier (Azir, Xerath) und Sivir verursachen Flächenschaden auf große Distanz.',
        'Amumu bringt einen sehr starken Teamangriff mit.',
        'Sivir gibt dem ganzen Team Tempo zum Angreifen oder Absetzen.',
      ],
      weaknesses: [
        'Xerath als Support ist ein Wagnis: verwundbar, wenn er gefangen wird.',
        'Außer Amumu gibt es wenige schnelle Angriffswerkzeuge.',
      ],
    },
  },
  'team-piltover': {
    es: {
      name: 'Equipo Piltover',
      plan: 'La tecnología al servicio del orden: Caitlyn, Orianna y Seraphine controlan el alcance mientras Camille y Vi se lanzan sobre el objetivo elegido. Tended la trampa y luego cerradla.',
      strengths: [
        'Camille y Vi aíslan a su objetivo mientras las magas lo rematan.',
        'Orianna y Seraphine aportan escudos, control y daño en área.',
        'Caitlyn ejerce una enorme presión sobre las estructuras.',
      ],
      weaknesses: [
        'Los combos exigen una ejecución limpia: un error de sincronización sale caro.',
        'Caitlyn y Seraphine son frágiles ante un ataque enemigo.',
      ],
    },
    it: {
      name: 'Squadra Piltover',
      plan: 'La tecnologia al servizio dell’ordine: Caitlyn, Orianna e Seraphine controllano la distanza mentre Camille e Vi si gettano sul bersaglio scelto. Tendete la trappola, poi chiudetela.',
      strengths: [
        'Camille e Vi isolano il bersaglio mentre le maghe lo finiscono.',
        'Orianna e Seraphine portano scudi, controllo e danno ad area.',
        'Caitlyn esercita una pressione enorme sulle strutture.',
      ],
      weaknesses: [
        'Le combo richiedono un’esecuzione pulita: un errore di tempismo costa caro.',
        'Caitlyn e Seraphine sono fragili contro un attacco nemico.',
      ],
    },
    de: {
      name: 'Team Piltover',
      plan: 'Technologie im Dienst der Ordnung: Caitlyn, Orianna und Seraphine kontrollieren die Reichweite, während Camille und Vi sich auf das gewählte Ziel stürzen. Stellt die Falle und schnappt dann zu.',
      strengths: [
        'Camille und Vi isolieren ihr Ziel, während die Magierinnen es erledigen.',
        'Orianna und Seraphine bringen Schilde, Kontrolle und Flächenschaden mit.',
        'Caitlyn übt enormen Druck auf Strukturen aus.',
      ],
      weaknesses: [
        'Kombos erfordern saubere Ausführung: Ein Timing-Fehler kostet viel.',
        'Caitlyn und Seraphine sind gegen einen gegnerischen Angriff verwundbar.',
      ],
    },
  },
  'team-zaun': {
    es: {
      name: 'Equipo Zaun',
      plan: 'Caos organizado: Blitzcrank engancha, Warwick y Dr. Mundo absorben daño, Viktor y Jinx hacen explotar lo que quede. Cuando todo se tuerce, está funcionando.',
      strengths: [
        'Blitzcrank y Warwick encuentran capturas decisivas.',
        'Dr. Mundo es muy difícil de matar en peleas largas.',
        'Viktor y Jinx aportan daño en área que castiga a los enemigos agrupados.',
      ],
      weaknesses: [
        'Depende mucho de que Blitzcrank acierte un gancho.',
        'Poca protección para Jinx cuando llegan los asaltantes enemigos.',
      ],
    },
    it: {
      name: 'Squadra Zaun',
      plan: 'Caos organizzato: Blitzcrank aggancia, Warwick e Dr. Mundo assorbono i danni, Viktor e Jinx fanno saltare in aria quello che resta. Quando tutto va storto, sta funzionando.',
      strengths: [
        'Blitzcrank e Warwick trovano catture decisive.',
        'Dr. Mundo è molto difficile da uccidere negli scontri lunghi.',
        'Viktor e Jinx portano danno ad area che punisce i nemici raggruppati.',
      ],
      weaknesses: [
        'Dipende molto dal fatto che Blitzcrank colpisca un gancio.',
        'Poca protezione per Jinx quando arrivano gli assaltatori nemici.',
      ],
    },
    de: {
      name: 'Team Zaun',
      plan: 'Organisiertes Chaos: Blitzcrank zieht heran, Warwick und Dr. Mundo schlucken Schaden, Viktor und Jinx sprengen den Rest. Wenn alles aus dem Ruder läuft, funktioniert es.',
      strengths: [
        'Blitzcrank und Warwick finden entscheidende Fänge.',
        'Dr. Mundo ist in langen Kämpfen sehr schwer zu töten.',
        'Viktor und Jinx bringen Flächenschaden, der gruppierte Gegner bestraft.',
      ],
      weaknesses: [
        'Hängt stark davon ab, dass Blitzcrank einen Haken trifft.',
        'Wenig Schutz für Jinx, sobald gegnerische Angreifer eintreffen.',
      ],
    },
  },
  'team-bilgewater': {
    es: {
      name: 'Equipo Aguasturbias',
      plan: 'Los piratas atacan primero: Nautilus engancha, Twisted Fate revela a los objetivos, Miss Fortune y Graves hacen llover balas y Gangplank bombardea desde lejos. Buscad peleas cortas y sangrientas.',
      strengths: [
        'Mucho daño físico explosivo y en área.',
        'Twisted Fate y Gangplank dan presión en todo el mapa.',
        'Nautilus aporta un inicio sólido.',
      ],
      weaknesses: [
        'Casi solo daño físico: la armadura enemiga os perjudica.',
        'Las peleas largas sin curación ni escudos juegan en vuestra contra.',
      ],
    },
    it: {
      name: 'Squadra Acque Torbide',
      plan: 'I pirati colpiscono per primi: Nautilus aggancia, Twisted Fate rivela i bersagli, Miss Fortune e Graves fanno piovere proiettili, Gangplank bombarda da lontano. Puntate a scontri brevi e sanguinosi.',
      strengths: [
        'Molto danno fisico esplosivo e ad area.',
        'Twisted Fate e Gangplank danno pressione su tutta la mappa.',
        'Nautilus porta un ingaggio solido.',
      ],
      weaknesses: [
        'Quasi solo danno fisico: l’armatura nemica vi penalizza.',
        'Gli scontri lunghi senza cure né scudi giocano contro di voi.',
      ],
    },
    de: {
      name: 'Team Bilgewasser',
      plan: 'Die Piraten schlagen zuerst zu: Nautilus hakt, Twisted Fate deckt Ziele auf, Miss Fortune und Graves lassen Kugeln regnen, Gangplank bombardiert aus der Ferne. Setzt auf kurze, blutige Kämpfe.',
      strengths: [
        'Viel physischer Burst- und Flächenschaden.',
        'Twisted Fate und Gangplank üben Druck auf der ganzen Karte aus.',
        'Nautilus sorgt für einen soliden Angriff.',
      ],
      weaknesses: [
        'Fast nur physischer Schaden: Gegnerische Rüstung schadet euch.',
        'Lange Kämpfe ohne Heilung oder Schilde sprechen gegen euch.',
      ],
    },
  },
  'team-shadow-isles': {
    es: {
      name: 'Equipo Islas de la Sombra',
      plan: 'Un escuadrón de espectros: Thresh y Kalista forman un dúo letal, Viego toma el control de las peleas reclamando a los campeones caídos, Vex y Gwen castigan a quien se acerque. Jugad con paciencia y oportunismo.',
      strengths: [
        'El dúo Thresh–Kalista es letal: farol, una captura y un remate.',
        'Viego puede dar la vuelta a una pelea tomando el cuerpo de un campeón caído.',
        'Vex y Gwen son muy buenas contra objetivos que se lanzan a la pelea.',
      ],
      weaknesses: ['Poco daño en área contra equipos que no se agrupan.', 'Vex sufre contra campeones muy móviles.'],
    },
    it: {
      name: 'Squadra Isole Ombra',
      plan: 'Una squadra di spettri: Thresh e Kalista formano un duo letale, Viego prende il controllo degli scontri reclamando i campioni caduti, Vex e Gwen puniscono chiunque si avvicini. Giocate con pazienza e opportunismo.',
      strengths: [
        'Il duo Thresh–Kalista è letale: lanterna, una cattura e un finale.',
        'Viego può ribaltare uno scontro prendendo il controllo di un campione caduto.',
        'Vex e Gwen sono molto brave contro i bersagli che si gettano nella mischia.',
      ],
      weaknesses: [
        'Poco danno ad area contro le squadre che non si raggruppano.',
        'Vex fatica contro i campioni molto mobili.',
      ],
    },
    de: {
      name: 'Team Schatteninseln',
      plan: 'Ein Trupp von Wiedergängern: Thresh und Kalista bilden ein tödliches Duo, Viego übernimmt die Kontrolle über Kämpfe, indem er gefallene Champions beansprucht, Vex und Gwen bestrafen jeden, der sich nähert. Spielt geduldig und opportunistisch.',
      strengths: [
        'Das Duo Thresh–Kalista ist tödlich: Laterne, ein Fang und ein Finish.',
        'Viego kann einen Kampf drehen, indem er einen gefallenen Champion übernimmt.',
        'Vex und Gwen sind sehr stark gegen Ziele, die sich ins Gefecht stürzen.',
      ],
      weaknesses: [
        'Wenig Flächenschaden gegen Teams, die sich nicht gruppieren.',
        'Vex tut sich gegen sehr bewegliche Champions schwer.',
      ],
    },
  },
  'team-ixtal': {
    es: {
      name: 'Equipo Ixtal',
      plan: 'La selva de Ixtal sabe esconderse: Neeko y Nidalee tienden emboscadas, Malphite y Qiyana inician la pelea, Milio protege y cura. Jugad alrededor del agua, la maleza y las emboscadas.',
      strengths: [
        'Malphite y Qiyana tienen un inicio en área muy potente.',
        'Milio cura, purifica y protege a todo el equipo.',
        'Nidalee y Neeko aportan mucha sorpresa y control.',
      ],
      weaknesses: [
        'Neeko en la línea inferior es una apuesta: Ixtal no tiene un verdadero tirador.',
        'Poco daño sostenido: hay que iniciar y ganar rápido.',
      ],
    },
    it: {
      name: 'Squadra Ixtal',
      plan: 'La giungla di Ixtal sa nascondersi: Neeko e Nidalee tendono imboscate, Malphite e Qiyana avviano lo scontro, Milio protegge e cura. Giocate attorno all’acqua, ai cespugli e alle imboscate.',
      strengths: [
        'Malphite e Qiyana hanno un ingaggio ad area molto forte.',
        'Milio cura, purifica e protegge tutta la squadra.',
        'Nidalee e Neeko portano molta sorpresa e controllo.',
      ],
      weaknesses: [
        'Neeko nella corsia inferiore è una scommessa: Ixtal non ha un vero tiratore.',
        'Poco danno prolungato: bisogna ingaggiare e vincere in fretta.',
      ],
    },
    de: {
      name: 'Team Ixtal',
      plan: 'Der Dschungel von Ixtal weiß sich zu verstecken: Neeko und Nidalee legen Hinterhalte, Malphite und Qiyana eröffnen den Kampf, Milio schützt und heilt. Spielt rund um Wasser, Gebüsch und Hinterhalte.',
      strengths: [
        'Malphite und Qiyana haben einen sehr starken Flächenangriff.',
        'Milio heilt, reinigt und schützt das ganze Team.',
        'Nidalee und Neeko bringen viel Überraschung und Kontrolle.',
      ],
      weaknesses: [
        'Neeko auf der unteren Lane ist ein Wagnis: Ixtal hat keinen echten Schützen.',
        'Wenig anhaltender Schaden: Ihr müsst angreifen und schnell gewinnen.',
      ],
    },
  },
  'team-mont-targon': {
    es: {
      name: 'Equipo Monte Targon',
      plan: 'Los herederos de las estrellas: Leona abre la pelea, Pantheon y Diana se lanzan, Zoe y Aphelios golpean desde atrás. Una partida de combos que premia a los equipos organizados.',
      strengths: [
        'Leona ofrece una cadena de control de masas muy fiable.',
        'Pantheon y Diana aportan un inicio rápido de asalto.',
        'Zoe y Aphelios tienen largo alcance para castigar a los objetivos atrapados.',
      ],
      weaknesses: [
        'Aphelios es exigente de jugar y frágil al principio.',
        'Pocas curaciones y escudos para sobrevivir a una pelea que se alarga.',
      ],
    },
    it: {
      name: 'Squadra Monte Targon',
      plan: 'Gli eredi delle stelle: Leona apre lo scontro, Pantheon e Diana si gettano all’attacco, Zoe e Aphelios colpiscono da dietro. Una partita di combo che premia le squadre organizzate.',
      strengths: [
        'Leona offre una catena di controllo molto affidabile.',
        'Pantheon e Diana portano un ingaggio rapido in tuffo.',
        'Zoe e Aphelios hanno lungo raggio per punire i bersagli intrappolati.',
      ],
      weaknesses: [
        'Aphelios è impegnativo da giocare e fragile all’inizio.',
        'Poche cure e scudi per sopravvivere a uno scontro che si prolunga.',
      ],
    },
    de: {
      name: 'Team Targon',
      plan: 'Die Erben der Sterne: Leona eröffnet den Kampf, Pantheon und Diana stürzen sich hinein, Zoe und Aphelios schlagen von hinten zu. Ein Spiel der Kombos, das gut organisierte Teams belohnt.',
      strengths: [
        'Leona liefert eine sehr zuverlässige Kette von Gruppenkontrolle.',
        'Pantheon und Diana bringen einen schnellen Sturzangriff.',
        'Zoe und Aphelios haben große Reichweite, um gefangene Ziele zu bestrafen.',
      ],
      weaknesses: [
        'Aphelios ist anspruchsvoll zu spielen und früh verwundbar.',
        'Wenig Heilung und Schilde, um einen langen Kampf zu überstehen.',
      ],
    },
  },
  'team-void': {
    es: {
      name: 'Equipo Vacío',
      plan: 'El Vacío lo consume todo: Kha’Zix caza a los objetivos aislados, Cho’Gath y Malzahar los inmovilizan, Vel’Koz y Kai’Sa rematan a distancia. Eliminad al enemigo objetivo por objetivo.',
      strengths: [
        'Mucho control de masas: Cho’Gath, Malzahar y Vel’Koz.',
        'Daño verdadero y explosivo que atraviesa a los tanques.',
        'Kha’Zix garantiza presión sobre los objetivos aislados.',
      ],
      weaknesses: [
        'Campeones que dependen de hechizos en área: los asaltantes pueden esquivarlos.',
        'Vel’Koz y Kai’Sa son frágiles si nadie los protege.',
      ],
    },
    it: {
      name: 'Squadra Vuoto',
      plan: 'Il Vuoto consuma tutto: Kha’Zix dà la caccia ai bersagli isolati, Cho’Gath e Malzahar li bloccano, Vel’Koz e Kai’Sa finiscono da lontano. Eliminate il nemico un bersaglio alla volta.',
      strengths: [
        'Moltissimo controllo: Cho’Gath, Malzahar e Vel’Koz.',
        'Danno puro ed esplosivo che trapassa i tank.',
        'Kha’Zix garantisce pressione sui bersagli isolati.',
      ],
      weaknesses: [
        'Campioni che dipendono da incantesimi ad area: gli assaltatori possono schivarli.',
        'Vel’Koz e Kai’Sa sono fragili se nessuno li protegge.',
      ],
    },
    de: {
      name: 'Team Leere',
      plan: 'Die Leere verschlingt alles: Kha’Zix jagt isolierte Ziele, Cho’Gath und Malzahar fesseln sie, Vel’Koz und Kai’Sa erledigen sie aus der Distanz. Löscht den Gegner Ziel für Ziel aus.',
      strengths: [
        'Jede Menge Gruppenkontrolle: Cho’Gath, Malzahar und Vel’Koz.',
        'Echter Schaden und Burst, der Tanks durchschneidet.',
        'Kha’Zix sorgt für Druck auf isolierte Ziele.',
      ],
      weaknesses: [
        'Champions, die von Flächenzaubern abhängen: Angreifer können ausweichen.',
        'Vel’Koz und Kai’Sa sind verwundbar, wenn niemand sie beschützt.',
      ],
    },
  },
  'team-vastaya': {
    es: {
      name: 'Equipo Vastaya',
      plan: 'Los hijos de los espíritus: Xayah y Rakan, un dúo inseparable, dominan el campo mientras Wukong, Rengar y Ahri se abalanzan sobre su presa. Apostad por la sorpresa y los combos.',
      strengths: [
        'Xayah y Rakan forman uno de los mejores dúos del juego.',
        'Wukong, Rengar y Ahri aportan mucho daño y movilidad.',
        'Varias herramientas de sigilo para pillar al enemigo desprevenido.',
      ],
      weaknesses: [
        'Un equipo frágil: pocos tanques y poca curación.',
        'Rengar y Wukong necesitan un inicio limpio para llegar al cuerpo a cuerpo.',
      ],
    },
    it: {
      name: 'Squadra Vastaya',
      plan: 'I figli degli spiriti: Xayah e Rakan, un duo inseparabile, tengono il campo mentre Wukong, Rengar e Ahri si avventano sulla preda. Puntate sulla sorpresa e sulle combo.',
      strengths: [
        'Xayah e Rakan formano uno dei migliori duo del gioco.',
        'Wukong, Rengar e Ahri portano molto danno e mobilità.',
        'Diversi strumenti di furtività per cogliere i nemici di sorpresa.',
      ],
      weaknesses: [
        'Una squadra fragile: pochi tank e poche cure.',
        'Rengar e Wukong hanno bisogno di un ingaggio pulito per arrivare in mischia.',
      ],
    },
    de: {
      name: 'Team Vastaya',
      plan: 'Die Kinder der Geister: Xayah und Rakan, ein unzertrennliches Duo, halten das Feld, während Wukong, Rengar und Ahri sich auf ihre Beute stürzen. Setzt auf Überraschung und Kombos.',
      strengths: [
        'Xayah und Rakan bilden eines der besten Duos des Spiels.',
        'Wukong, Rengar und Ahri bringen viel Schaden und Beweglichkeit.',
        'Mehrere Tarnwerkzeuge, um Gegner zu überraschen.',
      ],
      weaknesses: [
        'Ein verwundbares Team: wenige Tanks und kaum Heilung.',
        'Rengar und Wukong brauchen einen sauberen Angriff, um in den Nahkampf zu kommen.',
      ],
    },
  },
  'team-darkin': {
    es: {
      name: 'Equipo Darkin',
      plan: 'Las armas vivientes han vuelto: Aatrox y Zaahen sostienen la primera línea, Kayn y Naafiri se lanzan sobre objetivos frágiles, Varus domina a distancia. Una composición de luchadores y asesinos que no teme a la sangre.',
      strengths: [
        'Casi todos los campeones se curan durante las peleas.',
        'Naafiri y Kayn eliminan rápidamente a los objetivos frágiles.',
        'Varus controla zonas y da alcance al equipo.',
      ],
      weaknesses: [
        'Zaahen de soporte es una divertida apuesta, no una elección segura.',
        'Poco control de masas fiable y casi nada de protección para los aliados.',
      ],
    },
    it: {
      name: 'Squadra Darkin',
      plan: 'Le armi viventi sono tornate: Aatrox e Zaahen tengono la prima linea, Kayn e Naafiri si gettano sui bersagli fragili, Varus domina da lontano. Una composizione di combattenti e assassini che non teme il sangue.',
      strengths: [
        'Quasi tutti i campioni si curano durante gli scontri.',
        'Naafiri e Kayn eliminano rapidamente i bersagli fragili.',
        'Varus controlla le zone e dà portata alla squadra.',
      ],
      weaknesses: [
        'Zaahen da supporto è una divertente scommessa, non una scelta sicura.',
        'Poco controllo affidabile e quasi nessuna protezione per gli alleati.',
      ],
    },
    de: {
      name: 'Team Darkin',
      plan: 'Die lebenden Waffen sind zurück: Aatrox und Zaahen halten die Frontlinie, Kayn und Naafiri stürzen sich auf verwundbare Ziele, Varus herrscht aus der Distanz. Eine Kämpfer-und-Assassinen-Komposition, die kein Blut scheut.',
      strengths: [
        'Fast jeder Champion heilt sich im Kampf.',
        'Naafiri und Kayn schalten verwundbare Ziele schnell aus.',
        'Varus kontrolliert Zonen und gibt dem Team Reichweite.',
      ],
      weaknesses: [
        'Zaahen als Support ist ein spaßiges Wagnis, keine sichere Wahl.',
        'Wenig verlässliche Gruppenkontrolle und fast kein Schutz für Verbündete.',
      ],
    },
  },
};

/** Les textes d'une composition par défaut dans toutes les langues connues (français et anglais d'abord). */
export function allTextsOf(composition: DefaultComposition): DefaultComposition['texts'] {
  return { ...composition.texts, ...(EXTRA_COMPOSITION_TEXTS[composition.slug] ?? {}) };
}
