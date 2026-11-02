import { AnimatePresence, motion } from 'motion/react'
import { board } from '@/data/board'
import type { CoachId } from '@/data/coaches'
import { FORTUNE_COLOR, type FortuneCardId } from '@/data/fortune'
import { getSpace, type SpaceId, type SpaceType } from '@/data/spaces'
import type { UtilityId } from '@/data/utilities'
import { cardToShow, doublesThisTurn, rentQuote } from '@/game/engine'
import { DESTINATION_PAUSE_MS, DICE_FADE_MS, DICE_PARK_MS, DOUBLES_PAUSE_MS } from './motion'
import {
  activePlayerId,
  rentToConfirm,
  type GameState,
  type OwnableId,
  type PlayerId,
} from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { HorseCard } from './cards/HorseCard'
import { horseMap, horses, type HorseId } from '@/data/horses'
import type { LogEvent } from '@/game/log'
import { UtilityCard } from './cards/UtilityCard'
import { FINANCE_COLOR, type FinanceCardId } from '@/data/finance'
import { CoachCard } from './cards/CoachCard'
import { FinanceCard, FinanceCardBack } from './cards/FinanceCard'
import { FortuneCard, FortuneCardBack } from './cards/FortuneCard'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useIsPhone } from '@/hooks/useIsPhone'
import { useMenu } from '@/store/menu'
import { previewFinanceCardId } from '@/game/finance'
import { previewFortuneCardId } from '@/game/fortune'
import { playerColor } from './playerColors'
import { useDice } from '@/store/dice'
import { useGame } from '@/store/game'
import { useSkin } from '@/store/skin'
import { defaultFeltSkinId, feltMap } from '@/data/skins/felt'
import { DeckStack } from './DeckStack'
import { feltInk } from './feltInk'
import { DieFace } from './board/DieFace'
import { DIE_SLOT_SIZE, DieSlot } from './board/DieSlot'
import { spaceColor } from './spaceColor'
import { AuctionResultSheet } from './board/AuctionResultSheet'
import { AuctionSheet } from './board/AuctionSheet'
import { CardDrawSheet } from './board/CardDrawSheet'
import { DisqualifiedSheet } from './board/DisqualifiedSheet'
import { PurchaseSheet } from './board/PurchaseSheet'
import { DoublesStage } from './board/DoublesStage'
import { FitBetweenDecks } from './board/FitBetweenDecks'
import { LandingLine } from './board/LandingLine'
import { moveTrail } from './board/moveTrail'
import { TrailLayer } from './board/TrailLayer'
import { FeeCard } from './board/FeeCard'
import { RentCard } from './board/RentCard'
import { GRID_SIZE, position, SPACES_PER_SIDE } from './board/boardGrid'
import { Tile, type Side } from './board/Tile'
import { TOKEN_SIZE } from './board/tokenSizes'
import { Token } from './board/Token'
import { useHoppingPositions } from './board/hops'
import { HoppingToken } from './board/HoppingToken'

const CORNER_SIZE = '1.6fr'
const GRID_TEMPLATE = `${CORNER_SIZE} repeat(${GRID_SIZE - 2}, 1fr) ${CORNER_SIZE}`

if (!Number.isInteger(SPACES_PER_SIDE)) {
  throw new Error(`Board needs a multiple of 4 spaces, got ${board.length}`)
}

// A corner tile's outer corner follows the board's rounded edge: the board's radius
// (1.75rem) minus its padding (p-1.5, 0.375rem), so the two curves stay parallel.
const OUTER_CORNER: Record<Side, string> = {
  bottom: 'rounded-br-[1.375rem]',
  left: 'rounded-bl-[1.375rem]',
  top: 'rounded-tl-[1.375rem]',
  right: 'rounded-tr-[1.375rem]',
}

const TYPE_CARD_MAP: Record<
  Extract<SpaceType, 'horse' | 'utility' | 'coach' | 'finance' | 'fortune'>,
  (cardId: any) => React.ReactNode
> = {
  horse: (horseId: HorseId) => <HorseCard horseId={horseId} />,
  utility: (utilityId: UtilityId) => <UtilityCard utilityId={utilityId} />,
  coach: (coachId: CoachId) => <CoachCard coachId={coachId} />,
  finance: (financeId: FinanceCardId) => <FinanceCard financeCardId={financeId} />,
  fortune: (fortuneId: FortuneCardId) => <FortuneCard fortuneCardId={fortuneId} />,
}

type CardSpaceType = keyof typeof TYPE_CARD_MAP

function isCardSpaceType(type: SpaceType): type is CardSpaceType {
  return type in TYPE_CARD_MAP
}

const getCard = (spaceId: SpaceId) => {
  const space = getSpace(spaceId)
  if (!space) return null

  if (isCardSpaceType(space.type)) {
    if (space.type === 'finance') {
      return TYPE_CARD_MAP[space.type](previewFinanceCardId())
    }

    if (space.type === 'fortune') {
      return TYPE_CARD_MAP[space.type](previewFortuneCardId())
    }

    return TYPE_CARD_MAP[space.type](space.id)
  }

  return null
}

interface CentreFocus {
  key: string
  spaceId: SpaceId
  sheet: React.ReactNode
  /** Waiting on a person, so nothing may replace it. */
  blocking: boolean
}

/** What the board's centre is about right now, once the tokens have got there. */
function centreFocus(state: GameState, hasArrived: (id: PlayerId) => boolean): CentreFocus | null {
  const { phase } = state
  const drawn = cardToShow(state)
  if (drawn) {
    if (!hasArrived(drawn.playerId)) return null
    return {
      key: `draw-${state.rng}`,
      spaceId: drawn.spaceId,
      sheet: <CardDrawSheet state={state} drawn={drawn} />,
      blocking: true,
    }
  }
  if (phase.type === 'awaitingPurchase') {
    if (state.players[phase.playerId].isBot || !hasArrived(phase.playerId)) return null
    return {
      key: `buy-${phase.spaceId}`,
      spaceId: phase.spaceId as SpaceId,
      sheet: <PurchaseSheet state={state} phase={phase} />,
      blocking: true,
    }
  }
  if (phase.type === 'auction') {
    const humanStillIn = state.turnOrder.some(
      (id) => !state.players[id].isBot && !phase.passed.includes(id),
    )
    if (!humanStillIn) return null
    return {
      key: `auction-${phase.spaceId}`,
      spaceId: phase.spaceId as SpaceId,
      sheet: <AuctionSheet state={state} phase={phase} />,
      blocking: true,
    }
  }
  if (state.lastAuction) {
    return {
      key: `sold-${state.lastAuction.spaceId}`,
      spaceId: state.lastAuction.spaceId as SpaceId,
      sheet: <AuctionResultSheet state={state} result={state.lastAuction} />,
      blocking: true,
    }
  }
  if (phase.type === 'awaitingRoll' && hasArrived(phase.playerId)) {
    const player = state.players[phase.playerId]
    if (player.disqualified && !player.isBot) {
      return {
        key: `disqualified-${player.id}`,
        spaceId: 'disqualification',
        sheet: <DisqualifiedSheet state={state} playerId={player.id} />,
        blocking: true,
      }
    }
  }
  if (phase.type === 'rentDue' && hasArrived(phase.payment.payerId)) {
    const rent = phase.payment
    return {
      key: `rent-${rent.spaceId}`,
      spaceId: rent.spaceId as SpaceId,
      sheet: <RentCard state={state} rent={rent} />,
      blocking: rentToConfirm(state) !== null,
    }
  }
  if (phase.type === 'feeDue' && hasArrived(phase.playerId)) {
    return {
      key: `fee-${phase.spaceId}`,
      spaceId: phase.spaceId,
      sheet: (
        <FeeCard
          state={state}
          playerId={phase.playerId}
          amount={phase.amount}
          spaceId={phase.spaceId}
        />
      ),
      blocking: !state.players[phase.playerId].isBot,
    }
  }
  return null
}

// The space the current turn is about. While the moving token is on its way, that's where it's
// heading, so the tile lights up before the token sets off; once it lands, the space being bought
// or auctioned, otherwise where the active player stands.
function spaceInPlay(state: GameState, positions: Record<PlayerId, number>): SpaceId | null {
  const { phase } = state
  // During an auction the bidder changes, but the turn (and the move) is still the resumer's.
  const moverId = phase.type === 'auction' ? phase.resume.playerId : activePlayerId(phase)
  if (!moverId) return null

  const shown = positions[moverId]
  if (shown !== undefined && shown !== state.players[moverId].position) {
    return board[state.players[moverId].position]
  }
  if (phase.type === 'awaitingPurchase' || phase.type === 'auction') return phase.spaceId
  return board[shown ?? state.players[moverId].position]
}

// How far apart tokens sharing a tile sit, in pixels.
const TOKEN_SPREAD = 15

// Every player's token, in a layer over the tiles with the same grid. Each token is one grid
// item that changes cell as it hops, so it glides between tiles instead of being clipped by
// them or remounted. Ownership shows on the tiles themselves.
function TokenLayer({
  state,
  positions,
}: {
  state: GameState
  positions: Record<PlayerId, number>
}) {
  const activeId = activePlayerId(state.phase)

  return (
    <div
      className="pointer-events-none absolute inset-1.5 z-20 grid gap-0.5"
      style={{ gridTemplateColumns: GRID_TEMPLATE, gridTemplateRows: GRID_TEMPLATE }}
    >
      <AnimatePresence initial={false}>
        {state.turnOrder.map((id) => {
          const player = state.players[id]
          const shown = positions[id]
          if (shown === undefined) return null
          const { row, column } = position(shown)
          const sharing = state.turnOrder.filter((other) => positions[other] === shown)
          const offset = (sharing.indexOf(id) - (sharing.length - 1) / 2) * TOKEN_SPREAD

          return (
            <HoppingToken
              key={id}
              position={shown}
              arrived={shown === player.position}
              flying={player.disqualified !== null}
              size={TOKEN_SIZE.tile}
              style={{
                gridRow: row,
                gridColumn: column,
                translate: `${offset}px 0`,
                // The player whose turn it is sits on top of anyone sharing the tile.
                zIndex: id === activeId ? 1 : 0,
              }}
            >
              <Token
                color={player.color}
                name={player.name}
                active={id === activeId}
                disqualified={player.disqualified !== null}
                size={TOKEN_SIZE.tile}
              />
            </HoppingToken>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

// The doubles stage is tall, so the decks make way for it to stay full size.
const STAGE_DECK_SIZE = 0.52
// A move adds the dice and the landing line under the title, so they make some way for that too.
const MOVE_DECK_SIZE = 0.68

const STABLE_RIPPLE_S = 0.12

/** What makes a tile flash: changing owner, its stable being finished (rippling along the stable),
 * Start being passed, or someone being sent to Disqualification. */
function tileFlash(state: GameState, id: SpaceId, log: readonly (LogEvent & { id: number })[]) {
  if (id === 'start') {
    const last = log.findLast((event) => event.type === 'passedStart')
    return last && { key: last.id, color: 'var(--color-corner-start)' }
  }
  if (id === 'disqualification') {
    const last = log.findLast(
      (event) =>
        event.type === 'disqualified' || event.type === 'doped' || event.type === 'sentOff',
    )
    return last && { key: last.id, color: 'var(--color-corner-disqualification)' }
  }
  const ownership = state.ownership[id as OwnableId]
  if (!ownership) return undefined
  const { ownerId } = ownership
  const horse = horseMap.get(id as HorseId)
  const stable = horse ? horses.filter((other) => other.stableId === horse.stableId) : []
  const finished =
    ownerId !== null &&
    stable.length > 0 &&
    stable.every((other) => state.ownership[other.id]?.ownerId === ownerId)
  if (finished) {
    return {
      key: `stable-${ownerId}`,
      color: 'var(--color-warning)',
      delay: stable.findIndex((other) => other.id === id) * STABLE_RIPPLE_S,
    }
  }
  return {
    key: `owner-${ownerId}`,
    color: ownerId ? playerColor(state, ownerId) : 'var(--color-card-muted)',
  }
}

function previewSeatColor(state: GameState): string {
  return playerColor(state, activePlayerId(state.phase) ?? state.turnOrder[0])
}

export function Board({
  state = null,
  preview = false,
}: {
  state?: GameState | null
  /** A look-only copy, as in the style picker: it never moves the game on or shows its moments. */
  preview?: boolean
}) {
  const { text, t } = useI18n()
  const [currentCard, setCurrentCard] = useState<React.ReactNode | null>(null)
  const [tappedId, setTappedId] = useState<SpaceId | null>(null)
  const feltId = useSkin((s) => s.felt)

  const felt = feltMap.get(feltId) ?? feltMap.get(defaultFeltSkinId)!

  // Where tokens are drawn: hopping toward the engine's positions, one tile at a time.
  // They set off once the dice are out of the way, to give the way there a moment to read.
  const diceAtRest = useDice((d) => d.status === 'idle')
  const doubles = state ? doublesThisTurn(state) : 0
  const positions = useHoppingPositions(state, board.length, {
    hold: !diceAtRest,
    pauseMs: doubles > 0 ? DOUBLES_PAUSE_MS : DESTINATION_PAUSE_MS,
  })
  const log = useGame((s) => s.log)
  const landToken = useGame((s) => s.landToken)
  const movingId = state?.phase.type === 'moving' ? state.phase.playerId : null
  const movingArrived =
    movingId !== null && positions[movingId] === state?.players[movingId].position
  // The token has got there: only now does the space do anything.
  useEffect(() => {
    if (movingArrived && !preview) landToken()
  }, [movingArrived, landToken, preview])

  // The token is on the Start tile on its way past: the bonus is paid as it crosses.
  const collectStartBonus = useGame((s) => s.collectStartBonus)
  const crossingStart = movingId !== null && positions[movingId] === board.indexOf('start')
  useEffect(() => {
    if (crossingStart && !preview) collectStartBonus()
  }, [crossingStart, collectStartBonus, preview])

  const hasArrived = (id: PlayerId) => positions[id] === state?.players[id].position
  const focus = state && diceAtRest && !preview ? centreFocus(state, hasArrived) : null
  // A moment that's waiting on someone stays up; otherwise hovering a tile previews its card.
  const centerContent = focus?.sheet && (focus.blocking || !currentCard) ? focus.sheet : currentCard
  const trail = state && !preview && !focus ? moveTrail(state, positions) : null
  const inPlayId = state && !preview && !trail && spaceInPlay(state, positions)
  // A card's move has no dice of its own to show.
  const rolledMove = trail !== null && !(state?.phase.type === 'moving' && state.phase.byCard)
  // While the thrown dice are still where they landed, the title stays as it is.
  const stagePlayer = trail && rolledMove && diceAtRest && doubles > 0 ? trail.playerId : null
  // Nothing else takes the centre while a move is shown, not even hovering a tile.
  const moment = trail ? null : centerContent

  // On a phone the board is too small to hold a moment: it goes in the sheet under the board.
  const isPhone = useIsPhone() && !preview
  const stageElement = useMenu((s) => s.stageElement)
  const phoneStage = isPhone ? stageElement : null
  const shownContent = phoneStage ? null : moment
  const setStage = useMenu((s) => s.setStage)
  const stageOpen = phoneStage !== null && Boolean(moment)
  const stageSpace = focus && moment === focus.sheet ? focus.spaceId : null
  useEffect(() => {
    if (!isPhone) return
    setStage(stageOpen, stageSpace)
    return () => setStage(false, null)
  }, [isPhone, stageOpen, stageSpace, setStage])

  // Once the move is over, or if a roll led nowhere, the dice have no place to rest.
  const parked = useDice((d) => d.parked)
  const unpark = useDice((d) => d.unpark)
  useEffect(() => {
    if (parked && !rolledMove && !preview) unpark()
  }, [parked, rolledMove, preview, unpark])

  return (
    <div
      data-board
      className="relative aspect-square h-full w-full rounded-[1.75rem] p-1.5 shadow-2xl ring-1 shadow-black/50 ring-white/10"
      style={{ background: felt.background }}
    >
      <div
        className="absolute inset-32 rounded-[33%] border"
        style={{
          borderColor: felt.ring,
        }}
      />
      <div
        className="absolute inset-36 rounded-[33%] border border-dashed"
        style={{
          borderColor: felt.ringInner,
        }}
      />
      <div
        className="grid size-full gap-0.5"
        style={{
          gridTemplateColumns: GRID_TEMPLATE,
          gridTemplateRows: GRID_TEMPLATE,
        }}
      >
        {board.map((id, index) => {
          const space = getSpace(id)
          const { row, column, side } = position(index)
          const isCorner = index % SPACES_PER_SIDE === 0

          const color = spaceColor(space)
          const card = getCard(id)

          const ownership = state?.ownership[id as OwnableId]

          return (
            <div
              key={id}
              className={`[container-type:size] relative overflow-hidden rounded-md transition-[box-shadow,scale] hover:z-10 hover:shadow-[0_0_0_2px_var(--color-accent)] ${isCorner ? OUTER_CORNER[side] : ''} ${focus?.spaceId === id ? 'z-10 scale-115 shadow-[0_0_0_2px_var(--color-card)]' : ''} ${trail?.destination === index ? 'z-10 scale-110' : ''}`}
              style={{
                gridRow: row,
                gridColumn: column,
                boxShadow:
                  state && trail?.destination === index
                    ? `0 0 0 3px ${playerColor(state, trail.playerId)}`
                    : undefined,
              }}
              onPointerEnter={(e) => e.pointerType !== 'touch' && setCurrentCard(card)}
              onPointerLeave={(e) => e.pointerType !== 'touch' && setCurrentCard(null)}
              role="presentation"
              onClick={() => {
                if (!isPhone) return
                setTappedId(tappedId === id ? null : id)
                setCurrentCard(tappedId === id ? null : card)
              }}
            >
              <Tile
                spaceId={id}
                side={side}
                corner={isCorner}
                color={color}
                raceLevel={ownership?.raceLevel}
                owner={
                  state && ownership?.ownerId
                    ? {
                        color: playerColor(state, ownership.ownerId),
                        mortgaged: ownership.mortgaged,
                        rent: rentQuote(state, id as OwnableId),
                      }
                    : null
                }
                inPlay={id === inPlayId}
                flash={state ? tileFlash(state, id, log) : undefined}
                dimmed={
                  (focus !== null && focus.spaceId !== id) ||
                  (trail !== null && !trail.lit.has(index))
                }
              />
            </div>
          )
        })}

        <div
          data-board-centre
          data-dice-area={preview ? undefined : true}
          className="relative flex items-center justify-center"
          style={{
            ...(feltInk(felt) as React.CSSProperties),
            gridRow: `2 / ${GRID_SIZE}`,
            gridColumn: `2 / ${GRID_SIZE}`,
          }}
        >
          {/* The two face-down draw piles, tucked into opposite corners of the centre so
              the title and the shown card sit between them. */}
          {!focus && (
            <>
              <DeckStack
                back={<FinanceCardBack />}
                color={FINANCE_COLOR}
                label={text(getSpace('finance-1').name)}
                labelColor={felt.label}
                rotate={-14}
                origin="top left"
                className="top-[6%] left-[8%]"
              />
              <DeckStack
                back={<FortuneCardBack />}
                color={FORTUNE_COLOR}
                label={text(getSpace('fortune-1').name)}
                labelColor={felt.label}
                rotate={14}
                origin="bottom right"
                className="right-[8%] bottom-[5%]"
              />
            </>
          )}
          <AnimatePresence mode="wait">
            {state && stagePlayer ? (
              <motion.div
                key={`doubles-${doubles}`}
                className="relative z-10"
                exit={{ opacity: 0 }}
              >
                <FitBetweenDecks deckSize={STAGE_DECK_SIZE}>
                  <DoublesStage state={state} playerId={stagePlayer} trail={trail!} />
                </FitBetweenDecks>
              </motion.div>
            ) : shownContent ? (
              <motion.div
                key={focus?.key ?? 'card'}
                className="relative z-10"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.18 }}
              >
                {shownContent}
              </motion.div>
            ) : (
              <motion.div
                key="title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="relative z-10"
                style={{ color: felt.label }}
              >
                <FitBetweenDecks deckSize={trail ? MOVE_DECK_SIZE : 1}>
                  <div className="flex flex-col items-center gap-2">
                    <span className="type-stat">{t('app.gameName')}</span>
                    {state && (
                      <span className="text-sm font-medium tracking-[0.3em] uppercase opacity-80">
                        {t('layout.round', { round: state.round })}
                      </span>
                    )}
                    {state && preview && (
                      <span className="mt-3 flex gap-3">
                        <DieFace
                          value={4}
                          size={52}
                          rotate={-5}
                          seatColor={previewSeatColor(state)}
                        />
                        <DieFace
                          value={2}
                          size={52}
                          rotate={7}
                          seatColor={previewSeatColor(state)}
                        />
                      </span>
                    )}
                    <AnimatePresence>
                      {state && rolledMove && diceAtRest && (
                        <motion.span
                          key="dice"
                          className="flex items-start gap-3 overflow-visible"
                          initial={{ height: 0, marginTop: 0 }}
                          exit={{
                            height: 0,
                            marginTop: 0,
                            opacity: 0,
                            transition: {
                              delay: DICE_FADE_MS / 1000,
                              duration: DICE_PARK_MS / 1000,
                              ease: 'easeInOut',
                            },
                          }}
                          animate={{ height: DIE_SLOT_SIZE, marginTop: 12 }}
                          transition={{ duration: DICE_PARK_MS / 1000, ease: 'easeInOut' }}
                        >
                          <DieSlot
                            value={state.lastRoll?.[0] ?? 1}
                            rotate={-5}
                            seatColor={previewSeatColor(state)}
                          />
                          <DieSlot
                            value={state.lastRoll?.[1] ?? 1}
                            rotate={7}
                            seatColor={previewSeatColor(state)}
                          />
                        </motion.span>
                      )}
                      {trail && diceAtRest && (
                        <motion.span
                          key="landing"
                          className="block overflow-hidden"
                          initial={{ height: 0, opacity: 0, marginTop: 0 }}
                          animate={{
                            height: 'auto',
                            opacity: 1,
                            marginTop: 8,
                            transition: {
                              default: { duration: DICE_PARK_MS / 1000, ease: 'easeInOut' },
                              opacity: { delay: DICE_PARK_MS / 1000, duration: 0.25 },
                            },
                          }}
                          exit={{
                            height: 0,
                            opacity: 0,
                            marginTop: 0,
                            transition: {
                              default: {
                                delay: DICE_FADE_MS / 1000,
                                duration: DICE_PARK_MS / 1000,
                                ease: 'easeInOut',
                              },
                              opacity: { duration: 0.15 },
                            },
                          }}
                        >
                          <LandingLine trail={trail} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                </FitBetweenDecks>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {state && trail && (
        <TrailLayer
          trail={trail}
          color={playerColor(state, trail.playerId)}
          cell={position}
          template={GRID_TEMPLATE}
        />
      )}
      {state && <TokenLayer state={state} positions={positions} />}
      {phoneStage &&
        moment &&
        createPortal(<div className="flex flex-1 flex-col">{moment}</div>, phoneStage)}
    </div>
  )
}
