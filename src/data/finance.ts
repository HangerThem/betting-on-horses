import type { Localized } from '@/i18n/text'

export const FINANCE_COLOR = '#5fb3b3'

// Balance pass (see src/scripts/tune.ts): every 'payment' amount below is doubled from its
// original value, found by searching against the bot autoplay simulator. Income amounts are
// unchanged. Payments alone were too weak a money sink against the Start bonus, so games with
// 3+ players essentially never ended — see ORIGINAL_RULES_CONFIG in game/engine.ts.

type FinanceCardModifier = 'per-player' | 'per-race-preparation' | 'per-seasonal-race-preparation'
type FinanceCardType = 'payment' | 'income'

interface BaseFinanceCard {
  id: string
  title: Localized
  copies?: number
}

export interface FinanceAction {
  text: Localized
  type: FinanceCardType
  amount: number
  modifier?: FinanceCardModifier
}

export interface SingleActionFinanceCard extends BaseFinanceCard, FinanceAction {}

export interface MultiActionFinanceCard extends BaseFinanceCard {
  actions: readonly FinanceAction[]
}

export type FinanceCard = SingleActionFinanceCard | MultiActionFinanceCard

export const financeCards = [
  {
    id: 'contribution',
    title: {
      en: 'Contribution',
      cs: 'Příspěvek',
    },
    text: {
      en: 'Pay the contribution.\n**{amount}**',
      cs: 'Zaplať příspěvek.\n**{amount}**',
    },
    type: 'payment',
    amount: 4000, // was 2000
  },
  {
    id: 'insurance',
    title: {
      en: 'Insurance',
      cs: 'Pojištění',
    },
    text: {
      en: 'Pay the insurance.\n**{amount}**',
      cs: 'Zaplať pojištění.\n**{amount}**',
    },
    type: 'payment',
    amount: 2000, // was 1000
  },
  {
    id: 'materials-cost',
    title: {
      en: 'Materials Cost',
      cs: 'Náklady na materiály',
    },
    text: {
      en: 'Pay for the materials.\n**{amount}**',
      cs: 'Zaplať za materiály.\n**{amount}**',
    },
    type: 'payment',
    amount: 200, // was 100
  },
  {
    id: 'lottery-win',
    title: {
      en: 'Lottery',
      cs: 'Loterii',
    },
    text: {
      en: 'You won the lottery!\n**{amount}**',
      cs: 'Vyhrál jsi v loterii!\n**{amount}**',
    },
    type: 'income',
    amount: 1000,
  },
  {
    id: 'donation-large',
    title: {
      en: 'Donation',
      cs: 'Dar',
    },
    text: {
      en: 'You received a donation!\n**{amount}**',
      cs: 'Dostal jsi dar!\n**{amount}**',
    },
    type: 'income',
    amount: 4000,
  },
  {
    id: 'donation-small',
    title: {
      en: 'Donation',
      cs: 'Dar',
    },
    text: {
      en: 'You received a donation!\n**{amount}**',
      cs: 'Dostal jsi dar!\n**{amount}**',
    },
    type: 'income',
    amount: 2000,
  },
  {
    id: 'premium',
    title: {
      en: 'Premium',
      cs: 'Prémie',
    },
    text: {
      en: 'You received a premium!\n**{amount}**',
      cs: 'Dostal jsi prémii!\n**{amount}**',
    },
    type: 'income',
    amount: 500,
  },
  {
    id: 'penalty',
    title: {
      en: 'Penalty',
      cs: 'Pokuta',
    },
    text: {
      en: 'You received a penalty!\n**{amount}**',
      cs: 'Dostal jsi pokutu!\n**{amount}**',
    },
    type: 'payment',
    amount: 800, // was 400
  },
  {
    id: 'race-tax',
    title: {
      en: 'Race Tax',
      cs: 'Daň z dostihů',
    },
    actions: [
      {
        text: {
          en: 'Pay **{amount}** for each occupied race',
          cs: 'Zaplať **{amount}** za každý obsazený dostih',
        },
        type: 'payment',
        amount: 1600, // was 800
        modifier: 'per-race-preparation',
      },
      {
        text: {
          en: 'Pay **{amount}** for each occupied seasonal race',
          cs: 'Zaplať **{amount}** za každý obsazený hlavní dostih sezóny',
        },
        type: 'payment',
        amount: 4800, // was 2400
        modifier: 'per-seasonal-race-preparation',
      },
    ],
  },
  {
    id: 'renovation',
    title: {
      en: 'Renovation',
      cs: 'Renovace',
    },
    text: {
      en: 'You are renovating your stables.\nPay **{amount}** for each occupied race.',
      cs: 'Renovuješ své stáje.\nZaplať **{amount}** za každý obsazený dostih.',
    },
    type: 'payment',
    amount: 1000, // was 500
    modifier: 'per-race-preparation',
  },
  {
    id: 'debt',
    title: {
      en: 'Debt',
      cs: 'Dluh',
    },
    text: {
      en: 'Pay your debt.\n**{amount}**',
      cs: 'Zaplať svůj dluh.\n**{amount}**',
    },
    type: 'payment',
    amount: 6000, // was 3000
  },
  {
    id: 'tax-refund',
    title: {
      en: 'Tax Refund',
      cs: 'Vrácení daně',
    },
    text: {
      en: 'You received a tax refund!\n**{amount}**',
      cs: 'Dostal jsi vrácení daně!\n**{amount}**',
    },
    type: 'income',
    amount: 3000,
  },
  {
    id: 'birthday',
    title: {
      en: 'Birthday',
      cs: 'Narozeniny',
    },
    text: {
      en: 'You received gift from each player!\n**{amount}**',
      cs: 'Dostal jsi dárek od každého hráče!\n**{amount}**',
    },
    type: 'income',
    amount: 200,
    modifier: 'per-player',
  },
  {
    id: 'veterinary-bill',
    title: {
      en: 'Veterinary Bill',
      cs: 'Veterinární účet',
    },
    text: {
      en: 'Pay the veterinary bill.\n**{amount}**',
      cs: 'Zaplať veterinární účet.\n**{amount}**',
    },
    type: 'payment',
    amount: 1200,
  },
  {
    id: 'jockey-fee',
    title: {
      en: 'Jockey Fee',
      cs: 'Odměna žokeje',
    },
    text: {
      en: "Pay the jockey's fee.\n**{amount}**",
      cs: 'Zaplať odměnu žokeje.\n**{amount}**',
    },
    type: 'payment',
    amount: 800,
  },
  {
    id: 'betting-win',
    title: {
      en: 'Betting Win',
      cs: 'Výhra v sázce',
    },
    text: {
      en: 'You won a bet at the track!\n**{amount}**',
      cs: 'Vyhrál jsi sázku na dostizích!\n**{amount}**',
    },
    type: 'income',
    amount: 1200,
  },
  {
    id: 'betting-loss',
    title: {
      en: 'Betting Loss',
      cs: 'Prohra v sázce',
    },
    text: {
      en: 'You lost a bet at the track.\n**{amount}**',
      cs: 'Prohrál jsi sázku na dostizích.\n**{amount}**',
    },
    type: 'payment',
    amount: 1200,
  },
  {
    id: 'sponsorship-deal',
    title: {
      en: 'Sponsorship Deal',
      cs: 'Sponzorská smlouva',
    },
    text: {
      en: 'You signed a sponsorship deal!\n**{amount}**',
      cs: 'Podepsal jsi sponzorskou smlouvu!\n**{amount}**',
    },
    type: 'income',
    amount: 2000,
  },
  {
    id: 'inheritance',
    title: {
      en: 'Inheritance',
      cs: 'Dědictví',
    },
    text: {
      en: 'You received an inheritance!\n**{amount}**',
      cs: 'Dostal jsi dědictví!\n**{amount}**',
    },
    type: 'income',
    amount: 2500,
  },
  {
    id: 'tax-audit',
    title: {
      en: 'Tax Audit',
      cs: 'Daňová kontrola',
    },
    text: {
      en: 'You failed a tax audit.\nPay **{amount}**',
      cs: 'Neprošel jsi daňovou kontrolou.\nZaplať **{amount}**',
    },
    type: 'payment',
    amount: 1500,
  },
  {
    id: 'stable-upkeep',
    title: {
      en: 'Stable Upkeep',
      cs: 'Údržba stájí',
    },
    text: {
      en: 'Your stables need upkeep.\nPay **{amount}** for each occupied race.',
      cs: 'Tvé stáje potřebují údržbu.\nZaplať **{amount}** za každý obsazený dostih.',
    },
    type: 'payment',
    amount: 600,
    modifier: 'per-race-preparation',
  },
  {
    id: 'season-ticket-sales',
    title: {
      en: 'Season Ticket Sales',
      cs: 'Prodej permanentek',
    },
    text: {
      en: 'Fans buy season tickets!\nEarn **{amount}** for each occupied seasonal race.',
      cs: 'Fanoušci kupují permanentky!\nZískej **{amount}** za každý obsazený hlavní dostih sezóny.',
    },
    type: 'income',
    amount: 800,
    modifier: 'per-seasonal-race-preparation',
  },
  {
    id: 'prize-pool',
    title: {
      en: 'Prize Pool',
      cs: 'Společný fond',
    },
    text: {
      en: 'You win the shared prize pool!\nCollect **{amount}** from each player.',
      cs: 'Vyhráváš společný fond!\nZískej **{amount}** od každého hráče.',
    },
    type: 'income',
    amount: 150,
    modifier: 'per-player',
  },
  {
    id: 'open-day',
    title: {
      en: 'Open Day',
      cs: 'Den otevřených dveří',
    },
    actions: [
      {
        text: {
          en: 'Earn **{amount}** for each occupied race from visitors',
          cs: 'Získej **{amount}** za každý obsazený dostih od návštěvníků',
        },
        type: 'income',
        amount: 300,
        modifier: 'per-race-preparation',
      },
      {
        text: {
          en: 'Pay **{amount}** for the venue setup',
          cs: 'Zaplať **{amount}** za přípravu areálu',
        },
        type: 'payment',
        amount: 1000,
      },
    ],
  },
] as const satisfies readonly FinanceCard[]

export const financeCardMap = new Map(financeCards.map((card) => [card.id, card])) as ReadonlyMap<
  FinanceCardId,
  FinanceCard
>

export type FinanceCardId = (typeof financeCards)[number]['id']
