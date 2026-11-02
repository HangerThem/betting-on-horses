import type { Language } from '@/i18n/languages'

/** The numbers the guide quotes, read from the rules so they can't drift from the game. */
export type GuideValues = {
  start: string
  bonus: string
  vet1: string
  vet2: string
  coaches: string
  base: number
  paired: number
}

export type GuideBlock =
  | { kind: 'bullets'; items: [lead: string, rest: string][] }
  | { kind: 'steps'; items: [lead: string, rest: string][] }
  | { kind: 'note'; tone: 'accent' | 'gain' | 'warning'; text: string }
  | { kind: 'spaces'; items: { id: SpaceTile; title: string; text: string }[] }
  | { kind: 'rents'; caption: string; labels: string[] }

export type SpaceTile =
  | 'horse'
  | 'coach'
  | 'utility'
  | 'veterinary'
  | 'finance'
  | 'fortune'
  | 'start'
  | 'disqualification'
  | 'parking'
  | 'doping'

export type GuideSection = {
  id: string
  nav: string
  title: string
  intro: string
  blocks: GuideBlock[]
}

export type GuideCopy = {
  eyebrow: string
  headline: [string, string]
  lead: string
  back: string
  backShort: string
  backLobby: string
  stats: [value: string, label: string][]
  sections: GuideSection[]
}

const en = (v: GuideValues): GuideCopy => ({
  eyebrow: 'How to play',
  headline: ['Own the stables.', 'Outlast the table.'],
  lead: "Dostihy a sázky is a race around 40 spaces. Buy horses, complete stables, prepare them for races so their rent climbs, and keep enough cash to pay everyone else. The last player who isn't bankrupt wins.",
  back: 'Back to the game',
  backShort: 'Back',
  backLobby: 'Back to the lobby',
  stats: [
    ['2–6', 'players, bots welcome'],
    [v.start, 'starting cash each'],
    [v.bonus, 'for passing Start'],
    ['1', 'player left standing wins'],
  ],
  sections: [
    {
      id: 'setup',
      nav: 'Setting up',
      title: 'Setting up',
      intro: 'Two to six players sit around one screen. Any seat can be a bot.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            [
              `Everyone starts with ${v.start}`,
              'and a token on Start. Seat order is the turn order.',
            ],
            ['Every horse, coach and service starts with the bank.', 'Nobody owns anything yet.'],
            [
              'The Fortune and Finance decks are shuffled from the game’s seed,',
              'so the same seed always deals the same cards and dice.',
            ],
          ],
        },
      ],
    },
    {
      id: 'turn',
      nav: 'Your turn',
      title: 'Your turn',
      intro: 'Roll, move, deal with the space you land on, then end your turn.',
      blocks: [
        {
          kind: 'steps',
          items: [
            ['Roll both dice', 'and move your token that many spaces around the board.'],
            ['Pass or land on Start', `and the bank pays you ${v.bonus}.`],
            [
              'Resolve the space.',
              'Buy it, pay rent, draw a card, or nothing at all. See the next section.',
            ],
            [
              'Rolled doubles?',
              `Roll again after resolving the space. A third doubles in a row sends you straight to Disqualification instead of moving, and you don’t collect ${v.bonus}.`,
            ],
          ],
        },
        {
          kind: 'note',
          tone: 'accent',
          text: 'On your own turn you can also open your stable to prepare horses, sell preparations or mortgage, before or after you roll.',
        },
      ],
    },
    {
      id: 'spaces',
      nav: 'The spaces',
      title: 'The spaces',
      intro: 'Each space does one thing when you land on it.',
      blocks: [
        {
          kind: 'spaces',
          items: [
            {
              id: 'horse',
              title: 'Horse',
              text: 'Free: buy it or send it to auction. Owned: pay the owner the rent on its card, which grows with race preparations.',
            },
            {
              id: 'coach',
              title: 'Coach',
              text: `Rent depends on how many coaches the owner has: ${v.coaches}.`,
            },
            {
              id: 'utility',
              title: 'Transport and Stable',
              text: `Rent is your dice total × ${v.base}, or × ${v.paired} when one player owns both.`,
            },
            {
              id: 'veterinary',
              title: 'Veterinary',
              text: `Pay the bank ${v.vet1} at the first, ${v.vet2} at the second.`,
            },
            {
              id: 'finance',
              title: 'Finance',
              text: 'Draw a Finance card: money from or to the bank, or from the other players.',
            },
            {
              id: 'fortune',
              title: 'Fortune',
              text: 'Draw a Fortune card: move, skip turns, get disqualified, or keep Bribed Referee for later.',
            },
            {
              id: 'start',
              title: 'Start',
              text: `Collect ${v.bonus} every time you land on or pass it.`,
            },
            {
              id: 'disqualification',
              title: 'Disqualification',
              text: 'Just visiting, unless you were sent here. Then see section 06.',
            },
            { id: 'parking', title: 'Free parking', text: 'Nothing happens. Catch your breath.' },
            {
              id: 'doping',
              title: 'Doping',
              text: 'You fail the test and go straight to Disqualification. Your turn is over.',
            },
          ],
        },
      ],
    },
    {
      id: 'buying',
      nav: 'Buying and auctions',
      title: 'Buying and auctions',
      intro: 'Land on anything the bank still owns and you get first refusal at its printed price.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            ['Buy it and it’s yours.', 'Your colour appears on the tile.'],
            [
              'Decline, and it goes to auction straight away.',
              'Every player bids, you included, in seat order starting after you. Bids start from 1 and each one must beat the last. You can’t bid more cash than you have.',
            ],
            [
              'Pass and you’re out of that auction.',
              'When only the high bidder is left, they pay their bid and take it. If nobody bids at all, it stays with the bank.',
            ],
          ],
        },
      ],
    },
    {
      id: 'stables',
      nav: 'Stables and races',
      title: 'Stables and races',
      intro:
        'Horses come in stables of two or three, shown by the colour band. Owning a whole stable is where the money is.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            [
              'Own every horse in a stable',
              'and you can prepare any of them for races. Each preparation raises that horse’s rent, up to four.',
            ],
            [
              'After four preparations,',
              'enter the horse in the seasonal race for the highest rent of all.',
            ],
            [
              'Sell a preparation back',
              'to the bank at half what you paid, at any time on your turn.',
            ],
            [
              'A mortgaged horse can’t be prepared,',
              'and a horse with preparations can’t be mortgaged or traded until they’re sold.',
            ],
          ],
        },
        {
          kind: 'rents',
          caption:
            'Lady Anne’s rent. Each preparation costs {prep}; the seasonal race costs {seasonal}.',
          labels: [
            'Unprepared',
            '1 preparation',
            '2 preparations',
            '3 preparations',
            '4 preparations',
            'Seasonal race',
          ],
        },
      ],
    },
    {
      id: 'disqualification',
      nav: 'Disqualification',
      title: 'Disqualification',
      intro:
        'Three doubles in a row, the Doping corner or a Fortune card sends you to the Disqualification corner. Landing there by a normal roll is just a visit.',
      blocks: [
        {
          kind: 'steps',
          items: [
            [
              'On each turn, roll.',
              'Doubles free you, and you move by that roll at once. You don’t get the extra roll that doubles usually give.',
            ],
            [
              'No doubles?',
              'You stay put. After your third turn there you’re released, without moving that turn.',
            ],
            [
              'Holding Bribed Referee?',
              'Play it before you roll to walk out right away. You can also keep it, or sell it to another player.',
            ],
          ],
        },
        {
          kind: 'note',
          tone: 'gain',
          text: 'While disqualified you still collect rent, and you can still manage your stable.',
        },
      ],
    },
    {
      id: 'debt',
      nav: 'When you can’t pay',
      title: 'When you can’t pay',
      intro:
        'If you owe more than you have, the game stops and opens the debt screen. Raise the cash, then pay.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            ['Sell race preparations', 'for half their price.'],
            [
              'Mortgage a horse, coach or service',
              'for half its buy price. It earns no rent while mortgaged. Lifting the mortgage later costs that amount plus 10%.',
            ],
            ['Trade', 'with another player for cash, including selling a held card.'],
            [
              'Still short? Declare bankruptcy.',
              'Everything you own goes to the player you owe, mortgages included, or back to the bank if you owed the bank. Race preparations always return to the bank, and held cards go back under the Fortune deck. You leave the game.',
            ],
          ],
        },
        {
          kind: 'note',
          tone: 'warning',
          text: 'Rent is only charged when the owner’s space isn’t mortgaged. Landing on your own space costs nothing.',
        },
      ],
    },
    {
      id: 'trading',
      nav: 'Trading',
      title: 'Trading',
      intro:
        'On your turn you can offer any other player a swap of horses, coaches, services, held cards and cash, in any mix.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            ['They accept, decline or counter.', 'Nothing changes hands until both agree.'],
            ['Horses with race preparations can’t be traded.', 'Sell the preparations first.'],
            [
              'Bots answer on their own.',
              'An offer to a bot is accepted, declined or countered in a moment.',
            ],
          ],
        },
      ],
    },
    {
      id: 'winning',
      nav: 'Winning',
      title: 'Winning',
      intro:
        'Players drop out one by one as they go bankrupt. The last player still in the game wins, whatever their cash.',
      blocks: [
        {
          kind: 'note',
          tone: 'gain',
          text: 'Games run long by design. Complete a stable early, prepare it, and let the rent do the work.',
        },
      ],
    },
  ],
})

const cs = (v: GuideValues): GuideCopy => ({
  eyebrow: 'Jak hrát',
  headline: ['Vlastni stáje.', 'Přečkej všechny u stolu.'],
  lead: 'Dostihy a sázky jsou závod o 40 polích. Kupuj koně, skládej stáje, připravuj je na dostihy, aby rostlo jejich nájemné, a drž si dost peněz na placení ostatním. Vyhrává poslední hráč, který nezbankrotuje.',
  back: 'Zpět do hry',
  backShort: 'Zpět',
  backLobby: 'Zpět do lobby',
  stats: [
    ['2–6', 'hráčů, klidně i boti'],
    [v.start, 'počáteční hotovost'],
    [v.bonus, 'za průchod Startem'],
    ['1', 'poslední ve hře vyhrává'],
  ],
  sections: [
    {
      id: 'setup',
      nav: 'Příprava',
      title: 'Příprava',
      intro: 'Dva až šest hráčů sedí u jedné obrazovky. Každé místo může hrát bot.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            [`Každý začíná s ${v.start}`, 'a figurkou na Startu. Pořadí míst je pořadí tahů.'],
            ['Všichni koně, trenéři a služby začínají u banky.', 'Zatím nikdo nic nevlastní.'],
            [
              'Balíčky Náhoda a Finance se míchají podle seedu hry,',
              'takže stejný seed vždy rozdá stejné karty i kostky.',
            ],
          ],
        },
      ],
    },
    {
      id: 'turn',
      nav: 'Tvůj tah',
      title: 'Tvůj tah',
      intro: 'Hoď, posuň se, vyřeš pole, na kterém stojíš, a ukonči tah.',
      blocks: [
        {
          kind: 'steps',
          items: [
            ['Hoď oběma kostkami', 'a posuň figurku o tolik polí.'],
            ['Projdi Startem nebo na něm zastav', `a banka ti vyplatí ${v.bonus}.`],
            [
              'Vyřeš pole.',
              'Kup ho, zaplať nájem, lízni kartu, nebo se nestane nic. Viz další část.',
            ],
            [
              'Padla dvojice?',
              `Po vyřešení pole házíš znovu. Třetí dvojice v řadě tě místo pohybu pošle rovnou na Diskvalifikaci a ${v.bonus} nedostaneš.`,
            ],
          ],
        },
        {
          kind: 'note',
          tone: 'accent',
          text: 'Ve svém tahu můžeš před hodem i po něm otevřít stáj a připravovat koně, prodávat přípravy nebo dávat do zástavy.',
        },
      ],
    },
    {
      id: 'spaces',
      nav: 'Pole',
      title: 'Pole',
      intro: 'Každé pole dělá jednu věc, když na něm zastavíš.',
      blocks: [
        {
          kind: 'spaces',
          items: [
            {
              id: 'horse',
              title: 'Kůň',
              text: 'Volný: kup ho, nebo ho pošli do dražby. Vlastněný: zaplať majiteli nájem z karty, který roste s přípravami.',
            },
            {
              id: 'coach',
              title: 'Trenér',
              text: `Nájem závisí na počtu trenérů majitele: ${v.coaches}.`,
            },
            {
              id: 'utility',
              title: 'Přeprava a Stáje',
              text: `Nájem je součet kostek × ${v.base}, nebo × ${v.paired}, když jeden hráč vlastní obojí.`,
            },
            {
              id: 'veterinary',
              title: 'Veterinář',
              text: `Zaplať bance ${v.vet1} u prvního, ${v.vet2} u druhého.`,
            },
            {
              id: 'finance',
              title: 'Finance',
              text: 'Lízni kartu Finance: peníze od banky nebo bance, případně od ostatních hráčů.',
            },
            {
              id: 'fortune',
              title: 'Náhoda',
              text: 'Lízni kartu Náhoda: pohyb, vynechání tahů, diskvalifikace, nebo si nech Podplaceného rozhodčího na později.',
            },
            {
              id: 'start',
              title: 'Start',
              text: `Dostaneš ${v.bonus}, kdykoli na něm zastavíš nebo jím projdeš.`,
            },
            {
              id: 'disqualification',
              title: 'Diskvalifikace',
              text: 'Jen návštěva, pokud tě sem nikdo neposlal. Jinak viz část 06.',
            },
            { id: 'parking', title: 'Volné parkoviště', text: 'Nic se nestane. Vydechni.' },
            {
              id: 'doping',
              title: 'Doping',
              text: 'Neprojdeš testem a jdeš rovnou na Diskvalifikaci. Tvůj tah končí.',
            },
          ],
        },
      ],
    },
    {
      id: 'buying',
      nav: 'Nákup a dražby',
      title: 'Nákup a dražby',
      intro: 'Když zastavíš na něčem, co ještě vlastní banka, máš přednost za tištěnou cenu.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            ['Kup to a je to tvoje.', 'Na poli se objeví tvoje barva.'],
            [
              'Odmítni a jde to hned do dražby.',
              'Přihazují všichni včetně tebe, po pořadí míst od hráče za tebou. Příhozy začínají od 1 a každý musí překonat předchozí. Nemůžeš přihodit víc, než máš.',
            ],
            [
              'Pasuj a z dražby jsi venku.',
              'Když zbude jen nejvyšší přihazující, zaplatí a získá to. Když nepřihodí nikdo, zůstane to bance.',
            ],
          ],
        },
      ],
    },
    {
      id: 'stables',
      nav: 'Stáje a dostihy',
      title: 'Stáje a dostihy',
      intro:
        'Koně tvoří stáje po dvou nebo třech, poznáš je podle barvy. Celá stáj je to, co vydělává.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            [
              'Vlastni všechny koně ve stáji',
              'a můžeš kteréhokoli připravovat na dostihy. Každá příprava zvýší nájem, až čtyřikrát.',
            ],
            ['Po čtyřech přípravách', 'přihlas koně na sezónní dostih pro nejvyšší nájem.'],
            ['Přípravu prodej zpět', 'bance za polovinu ceny, kdykoli ve svém tahu.'],
            [
              'Koně v zástavě nelze připravovat',
              'a koně s přípravami nelze dát do zástavy ani vyměnit, dokud je neprodáš.',
            ],
          ],
        },
        {
          kind: 'rents',
          caption: 'Nájem Lady Anne. Každá příprava stojí {prep}, sezónní dostih {seasonal}.',
          labels: [
            'Bez přípravy',
            '1 příprava',
            '2 přípravy',
            '3 přípravy',
            '4 přípravy',
            'Sezónní dostih',
          ],
        },
      ],
    },
    {
      id: 'disqualification',
      nav: 'Diskvalifikace',
      title: 'Diskvalifikace',
      intro:
        'Na Diskvalifikaci tě pošlou tři dvojice v řadě, roh Doping nebo karta Náhoda. Zastavit tu běžným hodem je jen návštěva.',
      blocks: [
        {
          kind: 'steps',
          items: [
            [
              'V každém tahu házej.',
              'Dvojice tě osvobodí a hned se o ni posuneš. Další hod navíc nedostaneš.',
            ],
            ['Žádná dvojice?', 'Zůstáváš. Po třetím tahu tě propustí, v tom tahu se ale nehýbeš.'],
            [
              'Máš Podplaceného rozhodčího?',
              'Zahraj ho před hodem a jsi hned venku. Můžeš si ho i nechat, nebo prodat.',
            ],
          ],
        },
        {
          kind: 'note',
          tone: 'gain',
          text: 'I během diskvalifikace vybíráš nájem a můžeš spravovat svou stáj.',
        },
      ],
    },
    {
      id: 'debt',
      nav: 'Když nemáš na zaplacení',
      title: 'Když nemáš na zaplacení',
      intro:
        'Když dlužíš víc, než máš, hra se zastaví a otevře obrazovku dluhu. Sežeň peníze a zaplať.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            ['Prodej přípravy', 'za polovinu ceny.'],
            [
              'Dej koně, trenéra nebo službu do zástavy',
              'za polovinu nákupní ceny. V zástavě nevydělává. Vyplacení stojí tolik plus 10 %.',
            ],
            ['Obchoduj', 's jiným hráčem za peníze, třeba prodejem držené karty.'],
            [
              'Pořád málo? Vyhlas bankrot.',
              'Vše, co vlastníš, včetně zástav, dostane ten, komu dlužíš, nebo banka. Přípravy se vždy vrací bance a držené karty pod balíček Náhoda. Odcházíš ze hry.',
            ],
          ],
        },
        {
          kind: 'note',
          tone: 'warning',
          text: 'Nájem se platí jen za pole, které není v zástavě. Zastavit na vlastním poli nic nestojí.',
        },
      ],
    },
    {
      id: 'trading',
      nav: 'Obchodování',
      title: 'Obchodování',
      intro:
        'Ve svém tahu můžeš komukoli nabídnout výměnu koní, trenérů, služeb, držených karet a peněz v libovolné kombinaci.',
      blocks: [
        {
          kind: 'bullets',
          items: [
            [
              'Přijme, odmítne, nebo dá protinabídku.',
              'Dokud nesouhlasí oba, nic nemění majitele.',
            ],
            ['Koně s přípravami nelze vyměnit.', 'Nejdřív přípravy prodej.'],
            ['Boti odpovídají sami.', 'Nabídku přijmou, odmítnou nebo změní za okamžik.'],
          ],
        },
      ],
    },
    {
      id: 'winning',
      nav: 'Vítězství',
      title: 'Vítězství',
      intro: 'Hráči postupně odpadávají bankrotem. Poslední ve hře vyhrává bez ohledu na hotovost.',
      blocks: [
        {
          kind: 'note',
          tone: 'gain',
          text: 'Hry jsou záměrně dlouhé. Slož stáj brzy, připrav ji a nech nájem pracovat.',
        },
      ],
    },
  ],
})

export const guideCopy: Record<Language, (values: GuideValues) => GuideCopy> = { en, cs }
