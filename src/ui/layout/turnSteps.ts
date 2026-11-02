import { fortuneCardMap } from '@/data/fortune'
import { financeCardMap } from '@/data/finance'
import { getSpace, type SpaceId } from '@/data/spaces'
import { cardToShow } from '@/game/engine'
import { rentToConfirm, type GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'

export interface TurnSteps {
  /** Replaces the usual "{name}'s turn" heading. */
  heading?: { title: string; subtitle: string }
  labels: string[]
  step: number
  note?: string
}

// Rolled, moved, the thing being dealt with, then what comes next.
const CURRENT_STEP = 2

/** The turn told as what's actually happening, while something is being dealt with in the board's
 * centre. Null the rest of the time, when the turn panel shows the usual steps and the dice. */
export function useTurnSteps(state: GameState): TurnSteps | null {
  const { t, text, money } = useI18n()
  const { phase } = state
  const dice = state.lastRoll ?? []
  const isDoubles = dice.length === 2 && dice[0] === dice[1]
  const rolled = t(isDoubles ? 'turn.rolledDoubles' : 'turn.rolled', { dice: dice.join(' + ') })
  const spaceName = (id: SpaceId) => text(getSpace(id).name)
  const end = t('turn.step.end')

  if (phase.type === 'awaitingRoll') {
    const player = state.players[phase.playerId]
    if (player.disqualified && !player.isBot) {
      return {
        labels: [t('turn.disqualified'), t('turn.rollOrCard'), end],
        step: 1,
        note: t('turn.disqualifiedNote', { name: player.name }),
      }
    }
  }

  const drawn = cardToShow(state)
  if (drawn) {
    const card =
      drawn.type === 'fortune'
        ? fortuneCardMap.get(drawn.cardId)!
        : financeCardMap.get(drawn.cardId)!
    const again = phase.type === 'cardDrawn' && phase.resume.type === 'awaitingRoll'
    return {
      labels: [
        rolled,
        t('turn.movedTo', { space: spaceName(drawn.spaceId) }),
        t('turn.card', { card: text(card.title) }),
        again ? t('turn.rollAgain') : end,
      ],
      step: CURRENT_STEP,
      note: again ? t('turn.doublesNote', { name: state.players[drawn.playerId].name }) : undefined,
    }
  }

  const rent = rentToConfirm(state)
  if (rent) {
    return {
      labels: [
        rolled,
        t('turn.movedTo', { space: spaceName(rent.spaceId as SpaceId) }),
        t('turn.payRent', { name: state.players[rent.ownerId].name, amount: money(rent.amount) }),
        end,
      ],
      step: CURRENT_STEP,
      note: t('turn.rentNote', { name: state.players[rent.payerId].name }),
    }
  }

  if (phase.type === 'awaitingPurchase') {
    const space = spaceName(phase.spaceId as SpaceId)
    const name = state.players[phase.playerId].name
    return {
      labels: [rolled, t('turn.movedTo', { space }), t('turn.buyOrAuction'), end],
      step: CURRENT_STEP,
      note: state.config.auctionOnDecline
        ? t('turn.buyNote', { space, name })
        : t('turn.buyNoteNoAuction', { space }),
    }
  }

  const sold = state.lastAuction
  if (sold) {
    const space = spaceName(sold.spaceId as SpaceId)
    const winner = state.players[sold.winnerId].name
    const mover = phase.type === 'awaitingRoll' || phase.type === 'awaitingEndTurn' ? phase : null
    const moverPlayer = mover && state.players[mover.playerId]
    const passBack = moverPlayer && !moverPlayer.isBot && moverPlayer.id !== sold.winnerId
    return {
      labels: [
        rolled,
        t('turn.declined', { space }),
        t('turn.auctionWon', { name: winner }),
        mover?.type === 'awaitingRoll' ? t('turn.rollAgain') : end,
      ],
      step: CURRENT_STEP,
      note: passBack
        ? t('turn.auctionWonPass', { name: moverPlayer.name, space, winner })
        : t('turn.auctionWonNote', { space, winner }),
    }
  }

  if (phase.type === 'auction') {
    const space = spaceName(phase.spaceId as SpaceId)
    const bidder = state.players[phase.currentBidderId]
    return {
      heading: {
        title: t('turn.auction'),
        subtitle: t('turn.auctionNext', { name: bidder.name }),
      },
      labels: [
        rolled,
        t('turn.declined', { space }),
        t('turn.auctionBidding', { name: bidder.name }),
        end,
      ],
      step: CURRENT_STEP,
      note: bidder.isBot ? t('turn.auctionRounds') : t('turn.auctionPass', { name: bidder.name }),
    }
  }

  return null
}
