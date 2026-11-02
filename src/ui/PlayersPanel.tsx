import { AnimatePresence, motion } from 'motion/react'
import { financeCardMap } from '@/data/finance'
import { fortuneCardMap } from '@/data/fortune'
import { getSpace, type SpaceId } from '@/data/spaces'
import { activePlayerId, ownedBy, type GameState, type PlayerId } from '@/game/gameState'
import { cardToShow } from '@/game/engine'
import { useI18n } from '@/i18n/useI18n'
import { playerColor } from './playerColors'
import { Money } from './feedback/Money'

export function PlayersPanel({ state }: { state: GameState }) {
  const { t, text, money } = useI18n()
  const activeId = activePlayerId(state.phase)
  const winnerId = state.phase.type === 'gameOver' ? state.phase.winnerId : null
  const { phase } = state
  const sold = state.lastAuction
  const decliner = phase.type === 'auction' ? phase.resume.playerId : sold ? activeId : null
  const drawn = cardToShow(state)

  // What this player is in the middle of, when the board's centre is about them.
  function status(id: PlayerId): string | null {
    if (drawn?.playerId === id) {
      const card =
        drawn.type === 'fortune'
          ? fortuneCardMap.get(drawn.cardId)!
          : financeCardMap.get(drawn.cardId)!
      return t('players.drew', { card: text(card.title) })
    }
    if (phase.type === 'awaitingPurchase' && phase.playerId === id) {
      return t('players.deciding', { space: text(getSpace(phase.spaceId as SpaceId).name) })
    }
    if (sold) {
      if (sold.winnerId === id) {
        return t('players.won', {
          space: text(getSpace(sold.spaceId as SpaceId).name),
          amount: money(sold.amount),
        })
      }
      if (decliner === id) {
        return t('players.declined', { space: text(getSpace(sold.spaceId as SpaceId).name) })
      }
    }
    if (phase.type === 'auction') {
      if (phase.currentBidderId === id) return t('players.bidding')
      if (decliner === id) {
        return t('players.declined', { space: text(getSpace(phase.spaceId as SpaceId).name) })
      }
    }
    return null
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-white/10 bg-neutral-900/80 p-4 shadow-xl shadow-black/30 backdrop-blur-sm">
      <h2 className="px-1 text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
        {t('players.title')}
      </h2>
      <ul className="flex flex-col gap-2">
        {state.turnOrder.map((id) => {
          const player = state.players[id]
          const isActive = id === activeId || id === decliner || id === sold?.winnerId
          const isWinner = id === winnerId
          const color = playerColor(state, id)
          return (
            <motion.li
              key={id}
              layout
              className="relative flex items-center gap-3 overflow-hidden rounded-xl p-3"
              style={{
                backgroundColor: isActive ? 'rgba(255,255,255,0.06)' : 'transparent',
                boxShadow: isActive ? `inset 0 0 0 1px ${color}66` : undefined,
              }}
            >
              <span
                className="absolute inset-y-0 left-0 w-1 rounded-full"
                style={{ backgroundColor: color }}
                aria-hidden
              />
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ backgroundColor: color }}
                aria-hidden
              >
                {player.name.charAt(0).toUpperCase()}
              </span>

              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">
                    {player.name}
                    {player.isBot && (
                      <span className="ml-1.5 rounded-full bg-white/10 px-1.5 py-0.5 text-xs font-normal text-neutral-300">
                        {t('setup.player.bot')}
                      </span>
                    )}
                    <AnimatePresence>
                      {isWinner && (
                        <motion.span
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="ml-1 inline-block"
                        >
                          🏆
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  <Money amount={player.money} className="shrink-0 text-lg" />
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-400">
                  <span>{t('players.properties', { count: ownedBy(state, id).length })}</span>
                  {player.heldCards.length > 0 && (
                    <span>{t('players.heldCards', { count: player.heldCards.length })}</span>
                  )}
                  {status(id) && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 font-medium text-neutral-200">
                      {status(id)}
                    </span>
                  )}
                  {state.lastRent?.payerId === id && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 font-medium text-neutral-200">
                      {t('players.paidRent', { amount: money(state.lastRent.amount) })}
                    </span>
                  )}
                  {state.lastRent?.ownerId === id && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 font-medium text-neutral-200">
                      {t('players.receivedRent', { amount: money(state.lastRent.amount) })}
                    </span>
                  )}
                  {player.skipTurns > 0 && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-400">
                      {t('players.skipTurns', { turns: player.skipTurns })}
                    </span>
                  )}
                  {player.disqualified && (
                    <span className="rounded-full bg-red-500/15 px-2 py-0.5 font-medium text-red-400">
                      {t('players.disqualified', { turns: player.disqualified.turnsServed })}
                    </span>
                  )}
                </div>
              </div>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}
