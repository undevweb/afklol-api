/* eslint-disable max-len -- textes éditoriaux : une phrase par ligne */
import { LocaleEnum } from '../../champion/Enum/LocaleEnum';
import { CompositionKindEnum, CompositionRoleEnum } from '../Enum/CompositionRoleEnum';

export interface DefaultCompositionText {
  name: string;
  plan: string;
  strengths: string[];
  weaknesses: string[];
}

export interface DefaultComposition {
  slug: string;
  kind: CompositionKindEnum;
  /** Région (identifiant de la page Univers) ou peuple. */
  theme: string;
  /** Identifiants Data Dragon en minuscules (`drmundo`), résolus en clés Riot à l'insertion. */
  picks: Record<CompositionRoleEnum, string>;
  texts: Partial<Record<LocaleEnum, DefaultCompositionText>>;
}

const { TOP, JUNGLE, MID, BOTTOM, SUPPORT } = CompositionRoleEnum;
const { REGION, RACE } = CompositionKindEnum;

/**
 * Les compositions fournies avec le site (contenu stable, jamais lié à l'actualité du jeu). Insérées par la commande
 * `champions compositions` sans jamais écraser ce que l'administration a modifié ; on en ajoute ici sans migration.
 * Langues : fr et en.
 */
export const DEFAULT_COMPOSITIONS: DefaultComposition[] = [
  {
    slug: 'team-yordle',
    kind: RACE,
    theme: 'yordle',
    picks: { [TOP]: 'kled', [JUNGLE]: 'poppy', [MID]: 'veigar', [BOTTOM]: 'tristana', [SUPPORT]: 'lulu' },
    texts: {
      fr: {
        name: 'Team Yordle',
        plan: 'Cinq petits champions pour une grosse équipe : Lulu protège Tristana pendant que Veigar et Kled punissent quiconque approche. Tenez les lignes, accumulez de l’avance, puis finissez les combats groupés.',
        strengths: [
          'Lulu et Poppy rendent le carry de la voie du bas très difficile à atteindre.',
          'Les dégâts en rafale de Veigar et de Tristana font fondre les cibles isolées.',
          'Une équipe mobile en combat grâce aux sauts de Tristana et à la charge de Kled.',
        ],
        weaknesses: [
          'Peu de contrôle de foule à distance contre les équipes qui restent à portée.',
          'Veigar et Kled dépendent beaucoup de leur avance en début de partie.',
          'Des points de vie moyens : une équipe qui engage en premier peut vous écraser.',
        ],
      },
      en: {
        name: 'Team Yordle',
        plan: 'Five tiny champions, one big team: Lulu keeps Tristana alive while Veigar and Kled punish anyone who steps close. Hold the lanes, snowball a lead, then finish the grouped fights.',
        strengths: [
          'Lulu and Poppy make the bot-lane carry very hard to reach.',
          'Burst damage from Veigar and Tristana melts isolated targets.',
          'Mobile in fights thanks to Tristana’s jumps and Kled’s charge.',
        ],
        weaknesses: [
          'Little long-range crowd control against teams that stay at a distance.',
          'Veigar and Kled lean heavily on an early-game lead.',
          'Average health pools: a team that engages first can crush you.',
        ],
      },
    },
  },
  {
    slug: 'team-demacia',
    kind: REGION,
    theme: 'demacia',
    picks: { [TOP]: 'garen', [JUNGLE]: 'xinzhao', [MID]: 'lux', [BOTTOM]: 'vayne', [SUPPORT]: 'sona' },
    texts: {
      fr: {
        name: 'Team Demacia',
        plan: 'Une équipe d’honneur : Garen et Xin Zhao engagent au corps à corps pendant que Lux et Sona soutiennent à distance. Vayne finit les combats en traversant les tanks ennemis.',
        strengths: [
          'Un engagement solide avec Xin Zhao, et des boucliers de Sona et Lux.',
          'Un bon équilibre entre dégâts physiques (Vayne, Garen) et magiques (Lux).',
          'Un plan simple et efficace : tout le monde sait quoi faire.',
        ],
        weaknesses: [
          'Peu de mobilité : les équipes qui fuient ou harcèlent vous épuisent.',
          'Vayne et Sona sont fragiles si l’engagement échoue.',
        ],
      },
      en: {
        name: 'Team Demacia',
        plan: 'A team of honor: Garen and Xin Zhao dive in up close while Lux and Sona back them up from range. Vayne ends fights by cutting through enemy tanks.',
        strengths: [
          'Solid engage with Xin Zhao, plus shields from Sona and Lux.',
          'Good split between physical damage (Vayne, Garen) and magic damage (Lux).',
          'Simple and effective: everyone knows their job.',
        ],
        weaknesses: [
          'Low mobility: teams that run away or poke you will wear you down.',
          'Vayne and Sona are fragile if the engage fails.',
        ],
      },
    },
  },
  {
    slug: 'team-noxus',
    kind: REGION,
    theme: 'noxus',
    picks: { [TOP]: 'darius', [JUNGLE]: 'briar', [MID]: 'leblanc', [BOTTOM]: 'draven', [SUPPORT]: 'rell' },
    texts: {
      fr: {
        name: 'Team Noxus',
        plan: 'La force prime : prenez l’avantage tôt avec Draven, Briar et LeBlanc, puis laissez Rell et Darius verrouiller les combats. Chaque duel gagné doit nourrir la prochaine attaque.',
        strengths: [
          'Une très forte pression en début de partie sur toutes les voies.',
          'Rell et Darius accrochent la cible pour que Draven et LeBlanc la finissent.',
          'Un jeu agressif qui récompense l’initiative.',
        ],
        weaknesses: [
          'Une partie perdue tôt est très difficile à remonter.',
          'Peu de soins et de boucliers : les combats longs vous coûtent cher.',
          'Les équipes qui évitent le corps à corps neutralisent Darius et Briar.',
        ],
      },
      en: {
        name: 'Team Noxus',
        plan: 'Strength above all: grab an early lead with Draven, Briar and LeBlanc, then let Rell and Darius lock down the fights. Every duel you win should feed the next attack.',
        strengths: [
          'Heavy early pressure in every lane.',
          'Rell and Darius hold the target so Draven and LeBlanc can finish it.',
          'An aggressive style that rewards taking the initiative.',
        ],
        weaknesses: [
          'A game lost early is very hard to turn around.',
          'Little healing and few shields: long fights cost you.',
          'Teams that avoid melee range neutralize Darius and Briar.',
        ],
      },
    },
  },
  {
    slug: 'team-freljord',
    kind: REGION,
    theme: 'freljord',
    picks: { [TOP]: 'ornn', [JUNGLE]: 'volibear', [MID]: 'anivia', [BOTTOM]: 'ashe', [SUPPORT]: 'braum' },
    texts: {
      fr: {
        name: 'Team Freljord',
        plan: 'Le blizzard avant tout : ralentissez et immobilisez l’équipe adverse avec Ashe, Anivia et Ornn, puis laissez Volibear et Braum faire le travail au corps à corps. Votre force, c’est le contrôle de zone.',
        strengths: [
          'Énormément de ralentissements et d’étourdissements : l’adversaire ne peut pas fuir.',
          'Braum, Ornn et Volibear forment un mur très résistant.',
          'Anivia et Ashe contrôlent les passages étroits et défendent bien les objectifs.',
        ],
        weaknesses: [
          'Anivia et Ashe sont vulnérables aux plongeurs.',
          'Peu de mobilité pour rattraper une équipe qui vous évite.',
        ],
      },
      en: {
        name: 'Team Freljord',
        plan: 'Blizzard first: slow and lock down the enemy team with Ashe, Anivia and Ornn, then let Volibear and Braum do the work up close. Your strength is zone control.',
        strengths: [
          'Tons of slows and stuns: the enemy can’t run away.',
          'Braum, Ornn and Volibear form a very sturdy wall.',
          'Anivia and Ashe control chokepoints and defend objectives well.',
        ],
        weaknesses: ['Anivia and Ashe are vulnerable to divers.', 'Little mobility to catch a team that avoids you.'],
      },
    },
  },
  {
    slug: 'team-ionia',
    kind: REGION,
    theme: 'ionia',
    picks: { [TOP]: 'irelia', [JUNGLE]: 'leesin', [MID]: 'ahri', [BOTTOM]: 'jhin', [SUPPORT]: 'karma' },
    texts: {
      fr: {
        name: 'Team Ionia',
        plan: 'Équilibre et fluidité : Lee Sin et Irelia créent des ouvertures, Ahri enchaîne les captures, Jhin et Karma garantissent les dégâts à distance. Cherchez les combats rapides où chacun frappe à son tour.',
        strengths: [
          'Beaucoup de mobilité et d’outils d’escarmouche.',
          'Karma accélère et protège l’équipe pendant les engagements.',
          'Des menaces variées : l’adversaire a plusieurs cibles à surveiller en même temps.',
        ],
        weaknesses: [
          'Peu de points de vie : un mauvais engagement coûte cher.',
          'Les équipes avec plus de tanks et de soins vous usent lentement.',
        ],
      },
      en: {
        name: 'Team Ionia',
        plan: 'Balance and flow: Lee Sin and Irelia open up fights, Ahri chains catches, Jhin and Karma guarantee ranged damage. Look for quick fights where everyone takes a turn.',
        strengths: [
          'Lots of mobility and skirmishing tools.',
          'Karma speeds up and protects the team during engages.',
          'Varied threats: the enemy has many things to watch at once.',
        ],
        weaknesses: [
          'Low health pools: a bad engage is costly.',
          'Teams with more tanks and healing wear you down slowly.',
        ],
      },
    },
  },
  {
    slug: 'team-shurima',
    kind: REGION,
    theme: 'shurima',
    picks: { [TOP]: 'renekton', [JUNGLE]: 'amumu', [MID]: 'azir', [BOTTOM]: 'sivir', [SUPPORT]: 'xerath' },
    texts: {
      fr: {
        name: 'Team Shurima',
        plan: 'Le désert avance avec patience : Azir, Xerath et Sivir règnent à distance pendant qu’Amumu et Renekton protègent la ligne. Jouez les sièges et les combats d’objectifs.',
        strengths: [
          'Deux mages de siège (Azir, Xerath) et Sivir infligent des dégâts de zone à longue portée.',
          'Amumu offre un engagement de masse très puissant.',
          'Sivir donne de la vitesse à toute l’équipe pour engager ou fuir.',
        ],
        weaknesses: [
          'Xerath en soutien est un pari : fragile s’il est attrapé.',
          'Peu d’outils d’engagement rapide en dehors d’Amumu.',
        ],
      },
      en: {
        name: 'Team Shurima',
        plan: 'The desert advances with patience: Azir, Xerath and Sivir rule from range while Amumu and Renekton protect the line. Play for sieges and objective fights.',
        strengths: [
          'Two siege mages (Azir, Xerath) and Sivir deal long-range area damage.',
          'Amumu brings a very strong team-wide engage.',
          'Sivir gives the whole team speed to engage or disengage.',
        ],
        weaknesses: ['Xerath as a support is a gamble: fragile if caught.', 'Few fast engage tools outside of Amumu.'],
      },
    },
  },
  {
    slug: 'team-piltover',
    kind: REGION,
    theme: 'piltover',
    picks: { [TOP]: 'camille', [JUNGLE]: 'vi', [MID]: 'orianna', [BOTTOM]: 'caitlyn', [SUPPORT]: 'seraphine' },
    texts: {
      fr: {
        name: 'Team Piltover',
        plan: 'La technologie au service de l’ordre : Caitlyn, Orianna et Seraphine contrôlent la distance, Camille et Vi plongent sur la cible choisie. Préparez le piège, puis refermez-le.',
        strengths: [
          'Camille et Vi isolent leur cible pendant que les mages la finissent.',
          'Orianna et Seraphine apportent des boucliers, du contrôle et des dégâts de zone.',
          'Caitlyn assure une énorme pression sur les structures.',
        ],
        weaknesses: [
          'Des combos à exécuter avec précision : une erreur de timing coûte cher.',
          'Caitlyn et Seraphine sont fragiles face à un plongeon adverse.',
        ],
      },
      en: {
        name: 'Team Piltover',
        plan: 'Technology in service of order: Caitlyn, Orianna and Seraphine control range while Camille and Vi dive on the chosen target. Set the trap, then close it.',
        strengths: [
          'Camille and Vi isolate their target while the mages finish it.',
          'Orianna and Seraphine bring shields, control and area damage.',
          'Caitlyn applies huge pressure on structures.',
        ],
        weaknesses: [
          'Combos need clean execution: a timing mistake is costly.',
          'Caitlyn and Seraphine are fragile against an enemy dive.',
        ],
      },
    },
  },
  {
    slug: 'team-zaun',
    kind: REGION,
    theme: 'zaun',
    picks: { [TOP]: 'drmundo', [JUNGLE]: 'warwick', [MID]: 'viktor', [BOTTOM]: 'jinx', [SUPPORT]: 'blitzcrank' },
    texts: {
      fr: {
        name: 'Team Zaun',
        plan: 'Le chaos organisé : Blitzcrank attrape, Warwick et le Dr Mundo encaissent, Viktor et Jinx font exploser tout ce qui reste. Quand tout part en vrille, c’est que ça marche.',
        strengths: [
          'Blitzcrank et Warwick trouvent des captures décisives.',
          'Le Dr Mundo est très difficile à tuer dans les longs combats.',
          'Viktor et Jinx offrent des dégâts de zone qui punissent les groupes.',
        ],
        weaknesses: [
          'Dépend beaucoup de la réussite d’une capture de Blitzcrank.',
          'Peu de protection pour Jinx si les plongeurs adverses arrivent.',
        ],
      },
      en: {
        name: 'Team Zaun',
        plan: 'Organized chaos: Blitzcrank grabs, Warwick and Dr. Mundo soak up damage, Viktor and Jinx blow up whatever remains. When everything goes sideways, it’s working.',
        strengths: [
          'Blitzcrank and Warwick find decisive catches.',
          'Dr. Mundo is very hard to kill in long fights.',
          'Viktor and Jinx bring area damage that punishes grouped enemies.',
        ],
        weaknesses: [
          'Heavily depends on Blitzcrank landing a hook.',
          'Little protection for Jinx once enemy divers arrive.',
        ],
      },
    },
  },
  {
    slug: 'team-bilgewater',
    kind: REGION,
    theme: 'bilgewater',
    picks: {
      [TOP]: 'gangplank',
      [JUNGLE]: 'graves',
      [MID]: 'twistedfate',
      [BOTTOM]: 'missfortune',
      [SUPPORT]: 'nautilus',
    },
    texts: {
      fr: {
        name: 'Team Bilgewater',
        plan: 'Les pirates frappent d’abord : Nautilus accroche, Twisted Fate révèle les cibles, Miss Fortune et Graves arrosent, Gangplank bombarde de loin. Visez les combats courts et sanglants.',
        strengths: [
          'Beaucoup de dégâts physiques de zone et en rafale.',
          'Twisted Fate et Gangplank offrent de la pression sur toute la carte.',
          'Nautilus assure un engagement solide.',
        ],
        weaknesses: [
          'Presque uniquement des dégâts physiques : l’armure adverse vous coûte cher.',
          'Les combats prolongés sans soins ni boucliers jouent contre vous.',
        ],
      },
      en: {
        name: 'Team Bilgewater',
        plan: 'The pirates strike first: Nautilus hooks, Twisted Fate reveals targets, Miss Fortune and Graves rain bullets, Gangplank bombards from afar. Aim for short, bloody fights.',
        strengths: [
          'Lots of physical burst and area damage.',
          'Twisted Fate and Gangplank give pressure across the whole map.',
          'Nautilus provides a solid engage.',
        ],
        weaknesses: [
          'Almost only physical damage: enemy armor hurts you.',
          'Long fights without healing or shields work against you.',
        ],
      },
    },
  },
  {
    slug: 'team-shadow-isles',
    kind: REGION,
    theme: 'shadow-isles',
    picks: { [TOP]: 'gwen', [JUNGLE]: 'viego', [MID]: 'vex', [BOTTOM]: 'kalista', [SUPPORT]: 'thresh' },
    texts: {
      fr: {
        name: 'Team Îles obscures',
        plan: 'Une équipe de revenants : Thresh et Kalista forment un duo redoutable, Viego prend le contrôle des combats en volant les corps tombés, Vex et Gwen punissent ceux qui s’approchent. Jouez la patience et l’opportunisme.',
        strengths: [
          'Le duo Thresh–Kalista est redoutable : lanterne, capture, puis assaut.',
          'Viego peut renverser un combat en prenant la place d’un champion tombé.',
          'Vex et Gwen sont très efficaces contre les cibles qui se jettent dans la mêlée.',
        ],
        weaknesses: [
          'Peu de dégâts de zone contre les équipes qui ne se regroupent pas.',
          'Vex souffre face aux champions très mobiles.',
        ],
      },
      en: {
        name: 'Team Shadow Isles',
        plan: 'A squad of revenants: Thresh and Kalista build a deadly duo, Viego takes control of fights by claiming fallen champions, Vex and Gwen punish whoever steps in. Play patiently and opportunistically.',
        strengths: [
          'The Thresh–Kalista duo is deadly: lantern, a catch, then a follow-up.',
          'Viego can flip a fight by taking over a fallen champion.',
          'Vex and Gwen are very good against targets that rush into the fight.',
        ],
        weaknesses: [
          'Little area damage against teams that don’t group up.',
          'Vex struggles against highly mobile champions.',
        ],
      },
    },
  },
  {
    slug: 'team-ixtal',
    kind: REGION,
    theme: 'ixtal',
    picks: { [TOP]: 'malphite', [JUNGLE]: 'nidalee', [MID]: 'qiyana', [BOTTOM]: 'neeko', [SUPPORT]: 'milio' },
    texts: {
      fr: {
        name: 'Team Ixtal',
        plan: 'La jungle d’Ixtal sait se cacher : Neeko et Nidalee surprennent, Malphite et Qiyana lancent le combat, Milio protège et soigne. Jouez autour de l’eau, des buissons et des embuscades.',
        strengths: [
          'Malphite et Qiyana ont un engagement de zone très puissant.',
          'Milio soigne, purifie et protège toute l’équipe.',
          'Nidalee et Neeko apportent beaucoup de surprise et de contrôle.',
        ],
        weaknesses: [
          'Neeko en voie du bas est un pari : Ixtal n’a aucun vrai tireur.',
          'Peu de dégâts soutenus : il faut engager et gagner vite.',
        ],
      },
      en: {
        name: 'Team Ixtal',
        plan: 'The jungle of Ixtal knows how to hide: Neeko and Nidalee ambush, Malphite and Qiyana start the fight, Milio protects and heals. Play around water, brush and ambushes.',
        strengths: [
          'Malphite and Qiyana have a very strong area engage.',
          'Milio heals, cleanses and protects the whole team.',
          'Nidalee and Neeko bring plenty of surprise and control.',
        ],
        weaknesses: [
          'Neeko in the bot lane is a gamble: Ixtal has no true marksman.',
          'Little sustained damage: you need to engage and win fast.',
        ],
      },
    },
  },
  {
    slug: 'team-mont-targon',
    kind: REGION,
    theme: 'mount-targon',
    picks: { [TOP]: 'pantheon', [JUNGLE]: 'diana', [MID]: 'zoe', [BOTTOM]: 'aphelios', [SUPPORT]: 'leona' },
    texts: {
      fr: {
        name: 'Team Mont Targon',
        plan: 'Les héritiers des étoiles : Leona ouvre le combat, Pantheon et Diana plongent, Zoe et Aphelios frappent depuis l’arrière. Un jeu de combos qui récompense les équipes organisées.',
        strengths: [
          'Leona offre un enchaînement de contrôle très fiable.',
          'Pantheon et Diana apportent un engagement plongeant rapide.',
          'Zoe et Aphelios ont une grande portée pour punir les cibles prises au piège.',
        ],
        weaknesses: [
          'Aphelios est exigeant à jouer et fragile au début.',
          'Peu de soins et de boucliers pour tenir un combat qui s’éternise.',
        ],
      },
      en: {
        name: 'Team Mount Targon',
        plan: 'The heirs of the stars: Leona opens the fight, Pantheon and Diana dive, Zoe and Aphelios strike from behind. A combo-driven game that rewards organized teams.',
        strengths: [
          'Leona provides a very reliable chain of crowd control.',
          'Pantheon and Diana bring a fast diving engage.',
          'Zoe and Aphelios have long reach to punish trapped targets.',
        ],
        weaknesses: [
          'Aphelios is demanding to play and fragile early.',
          'Few heals and shields to survive a fight that drags on.',
        ],
      },
    },
  },
  {
    slug: 'team-void',
    kind: REGION,
    theme: 'void',
    picks: { [TOP]: 'chogath', [JUNGLE]: 'khazix', [MID]: 'malzahar', [BOTTOM]: 'kaisa', [SUPPORT]: 'velkoz' },
    texts: {
      fr: {
        name: 'Team Néant',
        plan: 'Le Néant dévore tout : Kha’Zix chasse les cibles isolées, Cho’Gath et Malzahar les immobilisent, Vel’Koz et Kai’Sa finissent à distance. Éliminez l’adversaire une cible après l’autre.',
        strengths: [
          'Énormément de contrôle de foule : Cho’Gath, Malzahar et Vel’Koz.',
          'Des dégâts bruts et en rafale qui percent les tanks.',
          'Kha’Zix garantit la pression sur les cibles isolées.',
        ],
        weaknesses: [
          'Des champions qui dépendent de leurs sorts de zone : les plongeurs peuvent les éviter.',
          'Vel’Koz et Kai’Sa sont fragiles si personne ne les protège.',
        ],
      },
      en: {
        name: 'Team Void',
        plan: 'The Void consumes everything: Kha’Zix hunts isolated targets, Cho’Gath and Malzahar lock them down, Vel’Koz and Kai’Sa finish from range. Remove the enemy one target at a time.',
        strengths: [
          'Tons of crowd control: Cho’Gath, Malzahar and Vel’Koz.',
          'True and burst damage that cuts through tanks.',
          'Kha’Zix guarantees pressure on isolated targets.',
        ],
        weaknesses: [
          'Champions that depend on area spells: divers can sidestep them.',
          'Vel’Koz and Kai’Sa are fragile if nobody protects them.',
        ],
      },
    },
  },
  {
    slug: 'team-vastaya',
    kind: RACE,
    theme: 'vastaya',
    picks: { [TOP]: 'monkeyking', [JUNGLE]: 'rengar', [MID]: 'ahri', [BOTTOM]: 'xayah', [SUPPORT]: 'rakan' },
    texts: {
      fr: {
        name: 'Team Vastaya',
        plan: 'Les enfants des esprits : Xayah et Rakan, duo inséparable, protègent le terrain pendant que Wukong, Rengar et Ahri fondent sur leur proie. Misez sur la surprise et les combos.',
        strengths: [
          'Xayah et Rakan forment l’un des meilleurs duos du jeu.',
          'Wukong, Rengar et Ahri apportent beaucoup de dégâts et de mobilité.',
          'Plusieurs outils de dissimulation pour surprendre.',
        ],
        weaknesses: [
          'Équipe fragile : peu de tanks ou de soins.',
          'Rengar et Wukong ont besoin d’un bon engagement pour entrer au corps à corps.',
        ],
      },
      en: {
        name: 'Team Vastaya',
        plan: 'The children of the spirits: Xayah and Rakan, an inseparable duo, hold the field while Wukong, Rengar and Ahri pounce on their prey. Bet on surprise and combos.',
        strengths: [
          'Xayah and Rakan make one of the best duos in the game.',
          'Wukong, Rengar and Ahri bring plenty of damage and mobility.',
          'Several stealth tools to catch enemies off guard.',
        ],
        weaknesses: [
          'A fragile team: few tanks and little healing.',
          'Rengar and Wukong need a clean engage to reach melee range.',
        ],
      },
    },
  },
  {
    slug: 'team-darkin',
    kind: RACE,
    theme: 'darkin',
    picks: { [TOP]: 'aatrox', [JUNGLE]: 'kayn', [MID]: 'naafiri', [BOTTOM]: 'varus', [SUPPORT]: 'zaahen' },
    texts: {
      fr: {
        name: 'Team Darkin',
        plan: 'Les armes vivantes sont de retour : Aatrox et Zaahen tiennent la première ligne, Kayn et Naafiri plongent sur les cibles fragiles, Varus règne à distance. Une composition de bruisers et d’assassins qui n’a pas peur du sang.',
        strengths: [
          'Presque tous les champions se soignent en combat.',
          'Naafiri et Kayn éliminent rapidement les cibles fragiles.',
          'Varus contrôle les zones et donne de la portée à l’équipe.',
        ],
        weaknesses: [
          'Zaahen en soutien est un pari amusant, pas une valeur sûre.',
          'Peu de contrôle de foule fiable et presque aucune protection pour les alliés.',
        ],
      },
      en: {
        name: 'Team Darkin',
        plan: 'The living weapons are back: Aatrox and Zaahen hold the front line, Kayn and Naafiri dive on fragile targets, Varus rules from range. A bruiser-and-assassin comp that isn’t afraid of blood.',
        strengths: [
          'Nearly every champion heals during fights.',
          'Naafiri and Kayn quickly eliminate fragile targets.',
          'Varus controls zones and gives the team range.',
        ],
        weaknesses: [
          'Zaahen as a support is a fun gamble, not a safe pick.',
          'Little reliable crowd control and almost no protection for allies.',
        ],
      },
    },
  },
];
