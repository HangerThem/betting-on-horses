import type { Localized } from '@/i18n/text'
import type { SpaceId, SpaceType } from './spaces'

export const FORTUNE_COLOR = '#86b86b'

// Where a move ends. `index` is a board position; negative counts from the end (-1 = last).
export type SpaceTarget = { id: SpaceId } | { nearest: SpaceType } | { index: number }

// Passing (or landing on) Start collects its money unless a card says otherwise, in either
// direction.
export type PassStart = 'collect' | 'skip'

export type FortuneEffect =
  | { type: 'move'; to: SpaceTarget; direction: 'forward' | 'backward'; passStart?: PassStart }
  // Negative steps move backward.
  | { type: 'move-steps'; steps: number; passStart?: PassStart }
  // amount is always positive: income comes from the bank, payment goes to it — same
  // convention as FinanceAction in data/finance.ts.
  | { type: 'income'; amount: number }
  | { type: 'payment'; amount: number }
  | { type: 'skip-turns'; turns: number }
  // Go straight to Disqualification and become disqualified; never collects Start money.
  | { type: 'disqualify' }

export interface FortuneCard {
  id: string
  // Markdown in every language, with `{<spaceId>.<property>}` placeholders. `{target.<property>}` refers to the
  // space the card's move goes to.
  title: Localized
  text: Localized
  effects: readonly FortuneEffect[]
  // How many copies are in the deck (default 1).
  copies?: number
  // Kept by the player (out of the deck) until used; can be sold to other players.
  keep?: 'cancel-disqualification'
}

export const fortuneCards = [
  {
    id: 'back-to-free-parking',
    title: {
      en: 'Unexpected Detour',
      cs: 'Nečekaná odbočka',
    },
    text: {
      en: 'Go back to **{target.name}**.\nIf you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Vrať se na **{target.name}**.\nPokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move', to: { id: 'free-parking' }, direction: 'backward' }],
  },
  {
    id: 'skip-turn',
    title: {
      en: 'Falling Behind',
      cs: 'Nestíháš',
    },
    text: {
      en: 'Skip your next turn.',
      cs: 'Vynechej příští tah.',
    },
    effects: [{ type: 'skip-turns', turns: 1 }],
  },
  {
    id: 'skip-two-turns',
    title: {
      en: 'Double Trouble',
      cs: 'Dvojí problém',
    },
    text: {
      en: 'Skip your next **2** turns.',
      cs: 'Vynechej příští **2** tahy.',
    },
    effects: [{ type: 'skip-turns', turns: 2 }],
    copies: 2,
  },
  {
    id: 'coaching-course',
    title: {
      en: 'Coaching Course',
      cs: 'Trenérský kurz',
    },
    text: {
      en: 'You are taking part in a coaching course!\nMove to the nearest **Coach** space. If you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Účastníš se trenérského kurzu!\nJdi na nejbližší pole **Trenér**. Pokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move', to: { nearest: 'coach' }, direction: 'forward' }],
  },
  {
    id: 'back-to-last-space',
    title: {
      en: 'Unexpected Travel',
      cs: 'Nečekaná cesta',
    },
    text: {
      en: 'Go back to the last space of the board (**{target.name}**).\nIf you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Vrať se na poslední pole hrací desky (**{target.name}**).\nPokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move', to: { index: -1 }, direction: 'backward' }],
  },
  {
    id: 'back-to-nearest-finance',
    title: {
      en: 'Financial Trouble',
      cs: 'Finanční potíže',
    },
    text: {
      en: 'Go back to the nearest **Finance** space.\nIf you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Vrať se na nejbližší pole **Finance**.\nPokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move', to: { nearest: 'finance' }, direction: 'backward' }],
    copies: 2,
  },
  {
    id: 'back-to-start-without-money',
    title: {
      en: 'Setback',
      cs: 'Zpět na Start',
    },
    text: {
      en: 'Go back to **{target.name}**\n(without collecting **{start.money}**).',
      cs: 'Vrať se na **{target.name}**\n(bez získání **{start.money}**).',
    },
    effects: [{ type: 'move', to: { id: 'start' }, direction: 'backward', passStart: 'skip' }],
  },
  {
    id: 'back-to-start-with-money',
    title: {
      en: 'Unexpected Detour',
      cs: 'Nečekaná odbočka',
    },
    text: {
      en: 'Go back to **{target.name}**.\nCollect **{start.money}**.',
      cs: 'Vrať se na **{target.name}**.\nZískej **{start.money}**.',
    },
    effects: [{ type: 'move', to: { id: 'start' }, direction: 'backward' }],
  },
  {
    id: 'back-to-disqualification',
    title: {
      en: 'Disqualification',
      cs: 'Distanc',
    },
    text: {
      en: 'Go back to **{target.name}**.\nIf you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Vrať se na **{target.name}**.\nPokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move', to: { id: 'disqualification' }, direction: 'backward' }],
  },
  {
    id: 'back-three-spaces',
    title: {
      en: 'Unexpected Detour',
      cs: 'Nečekaná odbočka',
    },
    text: {
      en: 'Go back **3** spaces.\nIf you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Vrať se o **3** pole zpět.\nPokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move-steps', steps: -3 }],
  },
  {
    id: 'disqualified',
    title: {
      en: 'Disqualification',
      cs: 'Distanc',
    },
    text: {
      en: 'You are **disqualified**!\nGo straight to **{disqualification.name}** without collecting **{start.money}**.',
      cs: 'Dostáváš **distanc**!\nJdi přímo na **{disqualification.name}** bez získání **{start.money}**.',
    },
    effects: [{ type: 'disqualify' }],
  },
  {
    id: 'cancel-disqualification',
    title: {
      en: 'Bribed Referee',
      cs: 'Podplacený rozhodčí',
    },
    text: {
      en: 'Cancel your **disqualification**!\nThis card can be kept or sold to other players.',
      cs: 'Zrušení **distancu**!\nTuto kartu si můžeš ponechat nebo prodat jinému hráči.',
    },
    effects: [],
    keep: 'cancel-disqualification',
  },
  {
    id: 'lucky-find',
    title: {
      en: 'Lucky Find',
      cs: 'Šťastný nález',
    },
    text: {
      en: 'You found some money on the ground!\n**{amount}**',
      cs: 'Našel jsi peníze na zemi!\n**{amount}**',
    },
    effects: [{ type: 'income', amount: 400 }],
  },
  {
    id: 'insurance-payout',
    title: {
      en: 'Insurance Payout',
      cs: 'Pojistné plnění',
    },
    text: {
      en: 'Your insurance pays out!\n**{amount}**',
      cs: 'Tvé pojištění vyplácí plnění!\n**{amount}**',
    },
    effects: [{ type: 'income', amount: 700 }],
  },
  {
    id: 'vet-fine',
    title: {
      en: 'Vet Fine',
      cs: 'Veterinární pokuta',
    },
    text: {
      en: 'You are fined for skipping a checkup.\nPay **{amount}**',
      cs: 'Dostáváš pokutu za vynechanou kontrolu.\nZaplať **{amount}**',
    },
    effects: [{ type: 'payment', amount: 500 }],
  },
  {
    id: 'breakdown-fine',
    title: {
      en: 'Breakdown Fine',
      cs: 'Pokuta za poruchu',
    },
    text: {
      en: 'Your transport breaks down on the road.\nPay **{amount}**',
      cs: 'Tvá doprava se cestou porouchá.\nZaplať **{amount}**',
    },
    effects: [{ type: 'payment', amount: 700 }],
  },
  {
    id: 'short-trip',
    title: {
      en: 'Short Trip',
      cs: 'Krátký výlet',
    },
    text: {
      en: 'Move forward **4** spaces.\nIf you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Postup o **4** pole vpřed.\nPokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move-steps', steps: 4 }],
  },
  {
    id: 'detour-through-the-stables',
    title: {
      en: 'Detour Through the Stables',
      cs: 'Odbočka přes stáje',
    },
    text: {
      en: 'Go back **2** spaces.\nIf you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Vrať se o **2** pole zpět.\nPokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move-steps', steps: -2 }],
  },
  {
    id: 'breakdown',
    title: {
      en: 'Breakdown',
      cs: 'Porucha',
    },
    text: {
      en: 'Your equipment breaks down.\nSkip your next turn.',
      cs: 'Tvé vybavení se porouchá.\nVynechej příští tah.',
    },
    effects: [{ type: 'skip-turns', turns: 1 }],
  },
  {
    id: 'promising-tip',
    title: {
      en: 'Promising Tip',
      cs: 'Slibný tip',
    },
    text: {
      en: 'A friend recommends a promising horse!\nMove to the nearest **Horse** space. If you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Přítel ti doporučí slibného koně!\nJdi na nejbližší pole **Kůň**. Pokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move', to: { nearest: 'horse' }, direction: 'forward' }],
  },
  {
    id: 'routine-checkup',
    title: {
      en: 'Routine Checkup',
      cs: 'Pravidelná kontrola',
    },
    text: {
      en: 'Time for a routine checkup!\nMove to the nearest **Veterinary** space. If you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Čas na pravidelnou kontrolu!\nJdi na nejbližší pole **Veterinární vyšetření**. Pokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move', to: { nearest: 'veterinary' }, direction: 'forward' }],
  },
  {
    id: 'equipment-upgrade',
    title: {
      en: 'Equipment Upgrade',
      cs: 'Vylepšení vybavení',
    },
    text: {
      en: 'You need new equipment!\nMove to **{target.name}**. If you pass **{start.name}**, collect **{start.money}**.',
      cs: 'Potřebuješ nové vybavení!\nJdi na **{target.name}**. Pokud projdeš **{start.name}**, získáš **{start.money}**.',
    },
    effects: [{ type: 'move', to: { id: 'transport' }, direction: 'forward' }],
  },
  {
    id: 'prize-ceremony',
    title: {
      en: 'Prize Ceremony',
      cs: 'Vyhlášení výsledků',
    },
    text: {
      en: "You're invited to a prize ceremony!\nMove to the nearest **Horse** space and collect **{amount}**.",
      cs: 'Jsi pozván na vyhlášení výsledků!\nJdi na nejbližší pole **Kůň** a získej **{amount}**.',
    },
    effects: [
      { type: 'move', to: { nearest: 'horse' }, direction: 'forward' },
      { type: 'income', amount: 300 },
    ],
  },
] as const satisfies readonly FortuneCard[]

export const fortuneCardMap = new Map(fortuneCards.map((card) => [card.id, card])) as ReadonlyMap<
  FortuneCardId,
  FortuneCard
>

export type FortuneCardId = (typeof fortuneCards)[number]['id']
