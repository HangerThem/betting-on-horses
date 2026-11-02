import { AnimatePresence, motion } from 'motion/react'
import type { GameState, PlayerId } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { Money } from '@/ui/feedback/Money'
import { StatusPill } from '@/ui/feedback/StatusPill'
import { HoldingChips } from '@/ui/HoldingChips'
import { playerColor } from '@/ui/playerColors'
import { isRowLit, playerStatus } from '@/ui/playerStatus'

/** One seat in the rail. Bankrupt players stay listed, greyed out. */
export function PlayerRow({ state, playerId }: { state: GameState; playerId: PlayerId }) {
  const { t, text } = useI18n()
  const player = state.players[playerId]
  const lit = isRowLit(state, playerId)
  const bankrupt = !state.turnOrder.includes(playerId)
  const status = playerStatus(state, playerId)

  const params = { ...status?.params }
  for (const [name, value] of Object.entries(status?.texts ?? {})) params[name] = text(value)

  return (
    <motion.li layout="position">
      {/* The ring and tint sit on a plain element: a motion element keeps the last value of a
          style that's taken away, which left every row that had been lit still ringed. */}
      <div
        className="relative flex items-start gap-3 overflow-visible rounded-xl p-2.5"
        style={{
          backgroundColor: lit ? 'rgb(255 255 255 / 0.06)' : undefined,
          boxShadow: lit ? `inset 0 0 0 1px ${playerColor(state, playerId)}` : undefined,
        }}
      >
        <AnimatePresence initial={false}>
          {bankrupt && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-xl bg-loss"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.5, 0] }}
              transition={{ duration: 0.9 }}
            />
          )}
        </AnimatePresence>
        <Token
          name={player.name}
          color={player.color}
          size={TOKEN_SIZE.rail}
          active={lit}
          bankrupt={bankrupt}
          disqualified={player.disqualified !== null}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={`truncate font-medium ${bankrupt ? 'text-muted line-through' : ''}`}>
                {player.name}
              </span>
              {player.isBot && (
                <span className="rounded border border-white/15 px-1 text-[0.625rem] font-semibold tracking-wider text-muted uppercase">
                  {t('setup.player.bot')}
                </span>
              )}
            </span>
            <Money
              amount={player.money}
              anchorId={playerId}
              className={`shrink-0 text-lg ${bankrupt ? 'text-muted' : ''}`}
            />
          </div>
          <HoldingChips state={state} playerId={playerId} />
          {status && (
            <span>
              <StatusPill tone={status.tone}>{t(status.key, params)}</StatusPill>
            </span>
          )}
        </div>
      </div>
    </motion.li>
  )
}
