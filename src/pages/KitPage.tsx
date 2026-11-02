import type { ReactNode } from 'react'
import type { SpaceId } from '@/data/spaces'
import type { GameState, RaceLevel } from '@/game/gameState'
import type { RentQuote } from '@/game/engine'
import { DpadGlyph, PadGlyph } from '@/ui/controller/PadGlyph'
import { ControllerPanelPreview } from '@/ui/controller/ControllerPanel'
import { Tile } from '@/ui/board/Tile'
import { Token } from '@/ui/board/Token'
import { RentCard } from '@/ui/board/RentCard'
import { SoldStamp } from '@/ui/board/SoldStamp'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { FortuneCardFace } from '@/ui/cards/FortuneCard'
import { CentreCard, SpaceCard } from '@/ui/cards/SpaceCard'
import { WayRow } from '@/ui/debt/DebtDialog'
import { LogEntry } from '@/ui/feedback/LogEntry'
import { Money } from '@/ui/feedback/Money'
import { OutcomeBadge } from '@/ui/feedback/OutcomeBadge'
import { StatusPill } from '@/ui/feedback/StatusPill'
import { WorthChart } from '@/ui/gameover/WorthChart'
import { HoldingChips } from '@/ui/HoldingChips'
import { BidChip } from '@/ui/inputs/BidChip'
import { Button } from '@/ui/inputs/Button'
import { AnytimeRow } from '@/ui/layout/AnytimeRow'
import { Panel } from '@/ui/layout/Panel'
import { SheetFooter, SheetHeader, SheetTitle } from '@/ui/layout/Sheet'
import { HeldCardRow, TurnPanel } from '@/ui/layout/SidePanels'
import {
  BOT_CARD_TURN_MS,
  BOT_RESULT_MS,
  BOT_THINK_MS,
  CARD_FLIP_MS,
  DESTINATION_PAUSE_MS,
  GAME_OVER_PAUSE_MS,
  HOLDING_PULSE_MS,
  MONEY_COUNT_MS,
  MONEY_FLOAT_MS,
  TOKEN_FLY_MS,
  TOKEN_HOP_MS,
} from '@/ui/motion'
import { PlayerRow } from '@/ui/PlayerRow'
import { SummaryStrip } from '@/ui/trade/SummaryStrip'
import { TradeItem } from '@/ui/trade/TradeItem'
import { kitGame } from './kitFixtures'

// Living reference for the UI kit, at /kit. Everything here is the real component or the
// real Tailwind token, so it can't drift from the game. Not translated: it's for developers.

const SWATCHES: { title: string; tokens: [token: string, label: string][] }[] = [
  {
    title: 'Surfaces and ink',
    tokens: [
      ['page', 'Page'],
      ['panel', 'Panel'],
      ['field', 'Field'],
      ['ink', 'Ink'],
      ['muted', 'Muted'],
      ['accent', 'Accent'],
      ['gain', 'Gain'],
      ['loss', 'Loss'],
    ],
  },
  {
    title: 'Felt',
    tokens: [
      ['felt', 'Felt'],
      ['felt-deep', 'Deep'],
      ['felt-deepest', 'Deepest'],
      ['felt-text', 'Felt text'],
      ['card', 'Card face'],
    ],
  },
  {
    title: 'Stables',
    tokens: [
      'orange',
      'brown',
      'light-blue',
      'green',
      'magenta',
      'yellow',
      'dark-green',
      'dark-blue',
    ].map((id) => [`stable-${id}`, id]),
  },
  {
    title: 'Space types',
    tokens: [
      ['space-coach', 'Coach'],
      ['space-service', 'Service'],
      ['space-finance', 'Finance'],
      ['space-fortune', 'Fortune'],
      ['space-corner', 'Corners, vet'],
    ],
  },
  {
    title: 'Players (first six = seats 1–6)',
    tokens: ['red', 'blue', 'teal', 'orange', 'purple', 'yellow', 'pink', 'green'].map((id) => [
      `player-${id}`,
      id,
    ]),
  },
]

function Swatch({ token, label }: { token: string; label: string }) {
  return (
    <div className="flex w-14 flex-col gap-1">
      <span
        className="h-9 rounded-lg border border-white/10"
        style={{ backgroundColor: `var(--color-${token})` }}
      />
      <span className="text-[0.7rem] leading-tight text-muted">{label}</span>
      <code className="text-[0.6rem] leading-tight text-muted">{token}</code>
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <span className="text-xs text-muted">{children}</span>
}

const flat = (amount: number): RentQuote => ({ type: 'flat', amount })

const TILES: {
  label: string
  spaceId: SpaceId
  color: string
  raceLevel?: RaceLevel
  owner?: { color: string; mortgaged: boolean; rent: RentQuote }
  inPlay?: boolean
  dimmed?: boolean
}[] = [
  { label: 'Free', spaceId: 'gavora', color: 'var(--color-stable-orange)' },
  {
    label: 'Owned',
    spaceId: 'neklan',
    color: 'var(--color-stable-light-blue)',
    owner: { color: '#457b9d', mortgaged: false, rent: flat(200) },
  },
  {
    label: '2 preparations',
    spaceId: 'pasek',
    color: 'var(--color-stable-brown)',
    raceLevel: 2,
    owner: { color: '#e63946', mortgaged: false, rent: flat(1800) },
  },
  {
    label: 'Seasonal race',
    spaceId: 'napoli',
    color: 'var(--color-stable-dark-blue)',
    raceLevel: 5,
    owner: { color: '#f4a261', mortgaged: false, rent: flat(40000) },
  },
  {
    label: 'Mortgaged',
    spaceId: 'mohyla',
    color: 'var(--color-stable-magenta)',
    owner: { color: '#457b9d', mortgaged: true, rent: flat(0) },
  },
  { label: 'In play', spaceId: 'gavora', color: 'var(--color-stable-orange)', inPlay: true },
  {
    label: 'Dimmed',
    spaceId: 'koran',
    color: 'var(--color-stable-brown)',
    raceLevel: 1,
    dimmed: true,
  },
]

export function KitPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
      <section className="flex flex-col gap-5">
        <h1 className="type-label text-muted">Colour</h1>
        <p className="type-body text-muted">
          Every colour is a Tailwind colour: <code>bg-panel</code>, <code>text-muted</code>,{' '}
          <code>border-stable-orange</code>, <code>ring-player-red/40</code>…
        </p>
        <div className="flex flex-wrap gap-x-10 gap-y-6">
          {SWATCHES.map(({ title, tokens }) => (
            <div key={title} className="flex flex-col gap-2">
              <span className="text-sm text-ink">{title}</span>
              <div className="flex flex-wrap gap-2">
                {tokens.map(([token, label]) => (
                  <Swatch key={token} token={token} label={label} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Type">
          <div className="flex flex-col gap-4 px-1">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="type-display text-ink">Dostihy</span>
              <Note>type-display · Katari 600 · 64–96 · titles, winner</Note>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="type-heading text-ink">Eva’s stable</span>
              <Note>type-heading · Katari 600 · 24–34 · sheet and stage titles</Note>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <Money amount={12200} className="text-xl text-ink" />
              <Note>type-money · Katari 600 · money in the rails (Money counts changes)</Note>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="type-body text-ink">Declining sends Gavora to auction.</span>
              <Note>type-body · Jost 400 · 15</Note>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="type-label text-muted">Table log</span>
              <Note>type-label · Jost 600 · 12 caps · panel labels</Note>
            </div>
          </div>
        </Panel>

        <Panel title="Buttons">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="large">Primary · one per view</Button>
            <Button variant="secondary" size="large">
              Secondary
            </Button>
            <Button variant="confirm" size="large">
              Confirm / Done
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-linear-to-b from-felt to-felt-deep p-3">
            <Button variant="felt" size="large">
              Secondary on the felt
            </Button>
            <Button variant="chip" size="large">
              1 400
            </Button>
            <Note>variant=&quot;felt&quot; · variant=&quot;chip&quot; for quick bids</Note>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="destructive" size="large">
              Destructive
            </Button>
            <Button size="large" locked="Own every horse in the stable first">
              Locked · says why on hover
            </Button>
          </div>
        </Panel>

        <Panel title="Board tiles">
          <div className="flex flex-wrap gap-3 rounded-xl bg-felt-deep p-4">
            {TILES.map(({ label, ...tile }) => (
              <div key={label} className="flex flex-col items-center gap-1.5">
                <div className="[container-type:size] relative h-24 w-16 overflow-hidden rounded-md">
                  <Tile side="bottom" {...tile} />
                </div>
                <span className="text-xs text-felt-text">{label}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 rounded-xl bg-felt-deep p-4">
            {(
              [
                ['start', 'bottom'],
                ['disqualification', 'left'],
                ['free-parking', 'top'],
                ['doping', 'right'],
              ] as const
            ).map(([spaceId, side]) => (
              <div
                key={spaceId}
                className="[container-type:size] relative size-24 overflow-hidden rounded-md"
              >
                <Tile spaceId={spaceId} side={side} corner color="" />
              </div>
            ))}
          </div>
          <p className="px-1 text-sm text-muted">
            Band = stable colour, dots = race preparations, star = seasonal race. Foot shows the
            price while free and the rent now once owned, in the owner’s colour.
          </p>
        </Panel>

        <Panel title="Tokens and feedback">
          <div className="flex gap-5 px-1">
            {(
              [
                ['Waiting', 'T', 'blue', {}],
                ['Active', 'E', 'red', { active: true }],
                ['Disqualified', 'J', 'teal', { disqualified: true }],
                ['Bankrupt', 'K', 'orange', { bankrupt: true }],
              ] as const
            ).map(([label, name, color, state]) => (
              <div key={label} className="flex flex-col items-center gap-1.5">
                <Token name={name} color={color} size={32} {...state} />
                <Note>{label}</Note>
              </div>
            ))}
          </div>
          <LogEntry color="#e63946" amount={600}>
            Eva passed Start
          </LogEntry>
          <LogEntry color="#e63946" amount={-500}>
            Eva paid the 1. Veterinary
          </LogEntry>
          <ul className="list-disc pl-5 text-sm text-muted">
            <li>
              Token pauses {DESTINATION_PAUSE_MS} ms on the lit destination, then hops{' '}
              {TOKEN_HOP_MS} ms a step.
            </li>
            <li>Money counts over {MONEY_COUNT_MS} ms; the log line lands at the same time.</li>
            <li>
              Cards flip in {CARD_FLIP_MS} ms; a bot turns its own after {BOT_CARD_TURN_MS} ms.
            </li>
            <li>
              Bots think {BOT_THINK_MS} ms before a move; a result stays {BOT_RESULT_MS} ms. Holding
              chips pulse {HOLDING_PULSE_MS} ms. Differences float {MONEY_FLOAT_MS} ms, tokens fly
              to Disqualification in {TOKEN_FLY_MS} ms, and game over waits {GAME_OVER_PAUSE_MS} ms.
              All from ui/motion.ts.
            </li>
          </ul>
        </Panel>

        <RowSamples />
        <RowPieces />
        <TurnSamples />
        <RailLists />
        <SheetParts />
        <TradeOutcomes />
        <GameOnlyParts />
      </div>
    </div>
  )
}

function RowSample({ label, state, id }: { label: string; state: GameState; id: string }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-3">
      <Note>{label}</Note>
      <ul>
        <PlayerRow state={state} playerId={id} />
      </ul>
    </div>
  )
}

function RowSamples() {
  const active = kitGame()
  const bidding = kitGame()
  bidding.phase = {
    type: 'auction',
    spaceId: 'gavora',
    currentBidderId: 'p3',
    highBid: 900,
    highBidderId: 'p2',
    passed: [],
    resume: { type: 'awaitingEndTurn', playerId: 'p1' },
  }
  const thinking = kitGame()
  thinking.phase = { type: 'awaitingRoll', playerId: 'p4', doublesCount: 0 }
  const disqualified = kitGame()
  disqualified.players.p1.disqualified = { turnsServed: 1 }
  disqualified.phase = { type: 'awaitingEndTurn', playerId: 'p2' }
  const debt = kitGame()
  debt.phase = {
    type: 'debt',
    debtorId: 'p2',
    creditorId: 'p4',
    amount: 3500,
    resume: { type: 'awaitingEndTurn', playerId: 'p2' },
  }

  return (
    <Panel title="Player row">
      <RowSample label="Active · their turn" state={active} id="p1" />
      <RowSample label="Idle" state={active} id="p2" />
      <RowSample label="Acting out of turn" state={bidding} id="p3" />
      <RowSample label="Bot" state={thinking} id="p4" />
      <RowSample label="Disqualified" state={disqualified} id="p1" />
      <RowSample label="In debt" state={debt} id="p2" />
      <RowSample label="Bankrupt · stays listed" state={active} id="p5" />
      <p className="px-1 text-sm text-muted">
        The active row gets a 1px ring in the seat colour and a ring around the token. One status
        pill at most, saying what that player is doing right now.
      </p>
    </Panel>
  )
}

function RowPieces() {
  return (
    <Panel title="Row pieces">
      <div className="flex items-end gap-4 px-1">
        <Token name="T" color="blue" size={TOKEN_SIZE.list} />
        <Token name="J" color="teal" size={TOKEN_SIZE.rail} />
        <Token name="E" color="red" size={TOKEN_SIZE.turn} active />
        <Token name="J" color="teal" size={TOKEN_SIZE.stage} active />
        <Note>TOKEN_SIZE · list 28 · rail 34 · turn 44 · stage 52 · also tile 24, hero 84</Note>
      </div>
      <div className="flex items-center gap-3 px-1">
        <HoldingChips state={kitGame()} playerId="p2" />
        <Note>Filled in stable or space colour, outline when mortgaged, pulses when new.</Note>
      </div>
      <div className="flex flex-wrap gap-2 px-1">
        <StatusPill>Rolling</StatusPill>
        <StatusPill tone="complete">Complete · can prepare</StatusPill>
        <StatusPill tone="warning">Raising cash</StatusPill>
        <StatusPill tone="danger">Disqualified</StatusPill>
        <StatusPill tone="muted">Thinking…</StatusPill>
      </div>
      <div className="flex items-center gap-4 px-1">
        <Money amount={12200} className="text-xl text-ink" />
        <span className="type-money text-xl text-gain">12,800</span>
        <span className="type-money text-xl text-loss">5,900</span>
        <Note>Tints only while counting, then settles to ink.</Note>
      </div>
    </Panel>
  )
}

function TurnSamples() {
  const mine = kitGame()
  const bot = kitGame()
  bot.phase = { type: 'awaitingRoll', playerId: 'p4', doublesCount: 0 }
  const wait = kitGame()
  wait.phase = {
    type: 'debt',
    debtorId: 'p2',
    creditorId: 'p4',
    amount: 3500,
    resume: { type: 'awaitingEndTurn', playerId: 'p2' },
  }
  return (
    <Panel title="Turn panel">
      <TurnPanel state={mine}>
        <Button size="large" cover="full">
          Roll the dice
        </Button>
      </TurnPanel>
      <TurnPanel state={wait}>{null}</TurnPanel>
      <TurnPanel state={bot}>{null}</TurnPanel>
    </Panel>
  )
}

function RailLists() {
  return (
    <Panel title="Rail lists">
      <div className="flex flex-col">
        <AnytimeRow title="My stable" note="Brown complete · prepare for races" />
        <AnytimeRow title="Propose a trade" note="Swap horses, cards or cash" />
        <AnytimeRow title="Mortgages" note="Not on your turn" disabled />
      </div>
      <LogEntry color="#457b9d" amount={600}>
        Tomáš passed Start
      </LogEntry>
      <LogEntry color="#e63946" amount={-1000}>
        Eva paid 1,000 to the 2. Veterinary
      </LogEntry>
      <LogEntry color="#457b9d">Tomáš rolled 5 + 3, landed on their own Japan</LogEntry>
      <ul>
        <HeldCardRow cardId="cancel-disqualification" />
      </ul>
    </Panel>
  )
}

function SheetParts() {
  return (
    <Panel title="Sheet parts">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-panel">
        <SheetHeader>
          <div className="flex items-center gap-3">
            <Token name="E" color="red" size={TOKEN_SIZE.turn} />
            <div className="flex flex-col">
              <SheetTitle>Eva’s stable</SheetTitle>
              <Note>One line on what this sheet is for.</Note>
            </div>
          </div>
          <span className="type-money text-2xl text-ink">9,400</span>
        </SheetHeader>
        <div className="flex flex-col gap-2 p-6">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            Group heading <StatusPill tone="complete">Complete · can prepare</StatusPill>
          </span>
          <ul>
            <WayRow
              color="var(--color-stable-brown)"
              title="Selected or done row"
              note="Tinted in the accent"
              amount="+500"
              tone="border-accent/60 bg-accent/15"
              action={
                <Button variant="secondary" cover="full">
                  Undo
                </Button>
              }
            />
          </ul>
        </div>
        <SheetFooter>
          <Note>Footer hint, left. Actions, right.</Note>
          <Button variant="confirm" size="large">
            Done
          </Button>
        </SheetFooter>
      </div>
    </Panel>
  )
}

function TradeOutcomes() {
  return (
    <Panel title="Trade and outcomes">
      <div className="grid gap-2 sm:grid-cols-3">
        <TradeItem
          name="Kostrava"
          note="Face value 3,600"
          color="var(--color-stable-green)"
          selected
          locked={false}
          onToggle={() => {}}
        />
        <TradeItem
          name="Neklan"
          note="Face value 2,800"
          color="var(--color-stable-light-blue)"
          selected={false}
          locked={false}
          onToggle={() => {}}
        />
        <TradeItem
          name="Pasek"
          note="2 preps · sell first"
          color="var(--color-stable-brown)"
          selected={false}
          locked
          onToggle={() => {}}
        />
      </div>
      <SummaryStrip
        leftLabel="Eva gives"
        left="1. Coach"
        rightLabel="Tomáš gives"
        right="Kostrava + 800"
        value="Face value 4,000 for 4,400"
      />
      <div className="flex flex-wrap items-center gap-6 px-1">
        <OutcomeBadge name="T" color="blue" accepted size={TOKEN_SIZE.stage} />
        <OutcomeBadge name="T" color="blue" accepted={false} size={TOKEN_SIZE.stage} />
        <div className="relative h-32 w-56 rounded-xl bg-linear-to-b from-felt to-felt-deep p-3">
          <span className="type-label text-felt-text">Sold at auction</span>
          <span className="absolute inset-x-0 top-6 bottom-0 block">
            <SoldStamp label="SOLD" />
          </span>
        </div>
        <ul className="flex flex-wrap gap-1.5 rounded-xl bg-linear-to-b from-felt to-felt-deep p-3">
          <BidChip color="#2a9d8f" state="current">
            To bid
          </BidChip>
          <BidChip color="#2a9d8f">Jana 900</BidChip>
          <BidChip color="#f4a261" state="out">
            Karel, out
          </BidChip>
        </ul>
      </div>
    </Panel>
  )
}

/** Parts only the game has, which the kit sheets don't cover. */
function GameOnlyParts() {
  const rentState = kitGame()
  rentState.ownership.tara.raceLevel = 1
  const rent = {
    payerId: 'p1',
    ownerId: 'p4',
    spaceId: 'tara' as const,
    amount: 2200,
    payerBefore: 9400,
    ownerBefore: 4300,
  }
  const chartState = kitGame()
  return (
    <Panel title="Game-only parts" className="lg:col-span-2">
      <p className="px-1 text-sm text-muted">Not on the kit sheets, built from the same tokens.</p>
      <div className="flex flex-wrap items-start gap-6 rounded-xl bg-linear-to-b from-felt to-felt-deep p-4">
        <div className="flex flex-col gap-2">
          <Note>Rent card</Note>
          <RentCard state={rentState} rent={rent} />
        </div>
        <div className="flex flex-col gap-2">
          <Note>Card draw</Note>
          <CentreCard>
            <FortuneCardFace fortuneCardId="lucky-find" />
          </CentreCard>
        </div>
        <div className="flex flex-col gap-2">
          <Note>Buy and auction stage</Note>
          <CentreCard>
            <SpaceCard id="gavora" />
          </CentreCard>
        </div>
      </div>
      <ul>
        <WayRow
          color="var(--color-space-coach)"
          title="Debt row · Mortgage 1. Coach"
          note="No rent while mortgaged · lift later for 2,200"
          amount="+2,000"
          action={
            <Button variant="confirm" cover="full">
              Do it
            </Button>
          }
        />
      </ul>
      <WorthChart state={chartState} order={['p3', 'p1', 'p4', 'p2', 'p5']} />
      <div className="flex flex-wrap items-center gap-2">
        <Note>Controller prompts</Note>
        {(['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'rs'] as const).map(
          (button) => (
            <PadGlyph key={button} button={button} />
          ),
        )}
        <DpadGlyph />
      </div>
      <ControllerPanelPreview />
    </Panel>
  )
}
