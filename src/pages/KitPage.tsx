import type { ReactNode } from 'react'
import type { SpaceId } from '@/data/spaces'
import type { RaceLevel } from '@/game/gameState'
import type { RentQuote } from '@/game/engine'
import { Tile } from '@/ui/board/Tile'
import { Token } from '@/ui/board/Token'
import { LogEntry } from '@/ui/feedback/LogEntry'
import { Money } from '@/ui/feedback/Money'
import { Button } from '@/ui/inputs/Button'
import { Panel } from '@/ui/layout/Panel'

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
      <code className="text-[0.6rem] leading-tight text-neutral-600">{token}</code>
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
                <div className="relative h-24 w-16 overflow-hidden rounded-md [container-type:size]">
                  <Tile side="bottom" {...tile} />
                </div>
                <span className="text-xs text-felt-text">{label}</span>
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
            <li>Token hops tile by tile, TOKEN_HOP_MS (90 ms) a step.</li>
            <li>Money counts over MONEY_COUNT_MS (400 ms); the log line lands at the same time.</li>
            <li>Cards flip in CARD_FLIP_MS (600 ms). All three live in ui/motion.ts.</li>
          </ul>
        </Panel>
      </div>
    </div>
  )
}
