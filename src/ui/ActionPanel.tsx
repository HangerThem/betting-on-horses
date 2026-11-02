import { activePlayerId, rentToConfirm, type GameState } from '@/game/gameState'
import { cardToShow } from '@/game/engine'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { DebtDialog } from '@/ui/debt/DebtDialog'
import { Button } from '@/ui/inputs/Button'
import { TradeOfferDialog } from '@/ui/trade/TradeOfferDialog'

const panel =
  'flex flex-col gap-3 rounded-2xl border border-white/10 bg-neutral-900/80 p-4 shadow-xl shadow-black/30 backdrop-blur-sm'
const title = 'font-katari text-lg font-semibold'
const subtitle = 'text-sm text-neutral-400'

export function ActionPanel({ state }: { state: GameState }) {
  const { t } = useI18n()
  const game = useGame()

  const phase = state.phase

  if (phase.type === 'lobby') return null

  if (phase.type === 'gameOver') {
    const winner = state.players[phase.winnerId]
    const rematch = () =>
      game.newGame(
        Object.values(state.players).map(({ id, name, color, isBot }) => ({
          id,
          name,
          color,
          isBot,
        })),
      )
    return (
      <div className={`${panel} items-center text-center`}>
        <p className={title}>🏆 {t('action.gameOver', { name: winner.name })}</p>
        <Button onClick={rematch}>{t('action.newGame')}</Button>
      </div>
    )
  }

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

  // A bot's move: nothing for anyone to press until it's done.
  const activeId = activePlayerId(phase)
  if (activeId && state.players[activeId].isBot) {
    return (
      <div className={panel}>
        <p className={subtitle}>
          {t('action.botThinking', { name: state.players[activeId].name })}
        </p>
      </div>
    )
  }

  if (phase.type === 'awaitingRoll') {
    const player = state.players[phase.playerId]
    const canUseCard = player.disqualified && player.heldCards.includes('cancel-disqualification')
    if (!canUseCard) return null
    return (
      <div className={panel}>
        <Button onClick={() => game.playHeldCard(phase.playerId)} variant="secondary">
          {t('action.useCard')}
        </Button>
      </div>
    )
  }

  if (phase.type === 'debt') return <DebtDialog state={state} phase={phase} />

  if (phase.type === 'trade')
    return <TradeOfferDialog key={JSON.stringify(phase.offer)} state={state} />

  // Rent comes first: the board shows it, and End Turn waits for the payer to confirm.
  if (rentToConfirm(state)) return null

  // awaitingEndTurn
  return (
    <div className={panel}>
      <Button onClick={() => game.endTurn()}>{t('action.endTurn')}</Button>
    </div>
  )
}
