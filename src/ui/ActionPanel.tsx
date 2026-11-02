import { activePlayerId, rentToConfirm, type GameState } from '@/game/gameState'
import { cardToShow, sentOffForDoubles } from '@/game/engine'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { DebtDialog } from '@/ui/debt/DebtDialog'
import { Button } from '@/ui/inputs/Button'
import { Panel } from '@/ui/layout/Panel'
import { TradeOfferDialog } from '@/ui/trade/TradeOfferDialog'

export function ActionPanel({ state }: { state: GameState }) {
  const { t } = useI18n()
  const game = useGame()

  const phase = state.phase

  if (phase.type === 'lobby') return null

  // The game page shows its own screen for this.
  if (phase.type === 'gameOver') return null

  // A card comes first, and purchases and auctions happen in the board's centre.
  if (
    cardToShow(state) ||
    state.lastAuction ||
    phase.type === 'moving' ||
    phase.type === 'awaitingPurchase' ||
    phase.type === 'auction'
  ) {
    return null
  }

  // A bot's move: the turn panel says so, and there's nothing for anyone to press.
  const activeId = activePlayerId(phase)
  if (activeId && state.players[activeId].isBot) return null

  if (phase.type === 'awaitingRoll') return null

  if (phase.type === 'debt') return <DebtDialog state={state} phase={phase} />

  if (phase.type === 'trade')
    return <TradeOfferDialog key={JSON.stringify(phase.offer)} state={state} />

  // Rent comes first: the board shows it, and End Turn waits for the payer to confirm.
  if (rentToConfirm(state) || phase.type === 'feeDue') return null

  // Three doubles: the turn panel has the button, as ending the turn is all that's left.
  if (sentOffForDoubles(state)) return null

  // awaitingEndTurn
  return (
    <Panel>
      <Button onClick={() => game.endTurn()}>{t('action.endTurn')}</Button>
    </Panel>
  )
}
