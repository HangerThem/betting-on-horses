import { motion } from 'motion/react'
import { horses } from '@/data/horses'
import { getSpace } from '@/data/spaces'
import { stables } from '@/data/stables'
import { netWorth } from '@/game/engine'
import { ownedBy, type Elimination, type GameState, type PlayerId } from '@/game/gameState'
import { ownsStable } from '@/game/race'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { TOKEN_SIZE } from '@/ui/board/tokenSizes'
import { Token } from '@/ui/board/Token'
import { Button } from '@/ui/inputs/Button'
import { playerColor } from '@/ui/playerColors'
import { Confetti } from './Confetti'
import { WorthChart } from './WorthChart'

const SEASONAL_LEVEL = 5

function useFinishLine(state: GameState, last: Elimination | undefined): string {
  const { t, text } = useI18n()
  if (!last) return ''
  const name = state.players[last.playerId].name
  const { reason, raceLevel } = last

  let how = t('final.how.plain', { name })
  if (reason?.kind === 'card') how = t('final.how.card', { name })
  if (reason?.kind === 'rent' || reason?.kind === 'fee') {
    const space = text(getSpace(reason.spaceId).name)
    how = t('final.how.space', { name, space })
    if (raceLevel === 1) how = t('final.how.onePrep', { name, space })
    if (raceLevel > 1 && raceLevel < SEASONAL_LEVEL) {
      how = t('final.how.preps', { name, space, count: raceLevel })
    }
    if (raceLevel === SEASONAL_LEVEL) how = t('final.how.seasonal', { name, space })
  }
  const after =
    last.creditorId === 'bank'
      ? t('final.toBank')
      : t('final.toPlayer', { name: state.players[last.creditorId].name })
  return `${how} ${after}`
}

/** The end of the game: who won and how, the final standings, and the game told as a chart. */
export function GameOverScreen({ state, winnerId }: { state: GameState; winnerId: PlayerId }) {
  const { t, money } = useI18n()
  const newGame = useGame((s) => s.newGame)
  const reset = useGame((s) => s.reset)
  const winner = state.players[winnerId]
  const eliminations = state.eliminations ?? []
  const finishLine = useFinishLine(state, eliminations.at(-1))

  // Winner first, then whoever lasted longest. Saves from before this was tracked can't say when
  // others went out, so they follow in seat order.
  const out = eliminations.toReversed().map((entry) => entry.playerId)
  const standings = [
    winnerId,
    ...out,
    ...Object.keys(state.players).filter((id) => id !== winnerId && !out.includes(id)),
  ]

  const completeStables = stables.filter((stable) => ownsStable(state, winnerId, stable.id)).length
  const owned = ownedBy(state, winnerId)
  const horseCount = horses.filter((horse) => owned.includes(horse.id)).length
  const otherSpaces = owned.length - horseCount

  function winnerNote(): string {
    const parts = [
      t(completeStables === 1 ? 'final.stableOne' : 'final.stables', { count: completeStables }),
      t(horseCount === 1 ? 'final.horseOne' : 'final.horses', { count: horseCount }),
    ]
    if (otherSpaces > 0)
      parts.push(t(otherSpaces === 1 ? 'final.otherOne' : 'final.others', { count: otherSpaces }))
    return parts.join(' · ')
  }

  function outNote(id: PlayerId): string {
    const round = eliminations.find((entry) => entry.playerId === id)?.round
    const note = round === undefined ? t('final.bankrupt') : t('final.bankruptIn', { round })
    return state.players[id].isBot ? t('final.botNote', { note }) : note
  }

  const rematch = () =>
    newGame(
      Object.values(state.players).map(({ id, name, color, isBot }) => ({
        id,
        name,
        color,
        isBot,
      })),
      state.config,
    )

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="flex min-h-screen items-center justify-center overflow-y-auto p-8 max-md:p-4"
      style={{
        background:
          'radial-gradient(ellipse 80% 70% at 50% 0%, var(--color-felt), var(--color-felt-deep) 60%, var(--color-felt-deepest))',
      }}
    >
      <Confetti color={playerColor(state, winnerId)} />
      <div className="grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 max-md:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <motion.div
          className="flex flex-col gap-5"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-center gap-3">
            <Token name={winner.name} color={winner.color} size={TOKEN_SIZE.hero} active />
            <span className="type-label text-felt-text">
              {t('final.eyebrow', { round: state.round })}
            </span>
          </div>
          <h1 className="type-display wrap-break-word text-ink">
            {t('auction.wins', { name: winner.name })}
          </h1>
          {finishLine && <p className="max-w-md text-lg text-ink/90">{finishLine}</p>}
          <div className="flex flex-wrap gap-3">
            <Button size="large" onClick={rematch}>
              {t('final.rematch')}
            </Button>
            <Button variant="felt" size="large" onClick={reset}>
              {t('final.lobby')}
            </Button>
          </div>
        </motion.div>

        <motion.section
          className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-felt-deepest/70 p-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <h2 className="type-label text-felt-text">{t('final.standings')}</h2>
          <ol className="flex flex-col gap-1">
            {standings.map((id, i) => {
              const player = state.players[id]
              const won = id === winnerId
              return (
                <motion.li
                  key={id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.4 + (standings.length - 1 - i) * 0.25 }}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${won ? 'border-felt-text/40 bg-white/5' : 'border-transparent'}`}
                >
                  <span className="w-5 text-center type-name text-felt-text">{i + 1}</span>
                  <Token name={player.name} color={player.color} size={TOKEN_SIZE.rail} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium text-ink">{player.name}</span>
                    <span className="truncate text-xs text-felt-text">
                      {won ? winnerNote() : outNote(id)}
                    </span>
                  </span>
                  <span className="shrink-0 type-money text-lg text-ink">
                    {money(won ? netWorth(state, id) : 0)}
                  </span>
                </motion.li>
              )
            })}
          </ol>
          <WorthChart state={state} order={standings} />
        </motion.section>
      </div>
    </motion.div>
  )
}
