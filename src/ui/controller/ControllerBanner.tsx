import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { activePlayerId, type GameState } from '@/game/gameState'
import { connectedPads, rumble } from '@/input/pad'
import { useI18n } from '@/i18n/useI18n'
import { effectiveMode, useControllers } from '@/store/controllers'
import { useDice } from '@/store/dice'
import { useGame } from '@/store/game'

const BANNER_MS = 2200

type Buzz = [duration: number, strong: number, weak: number]
const BUZZ_TURN: Buzz = [180, 0.4, 0.4]
const BUZZ_DICE: Buzz = [80, 0, 0.5]
const BUZZ_RENT: Buzz = [120, 0.3, 0.3]
const BUZZ_DISQUALIFIED: Buzz = [400, 1, 0.5]

/** Rumbles a controller, or all of them, if allowed. Every cue also shows on screen. */
function buzz([duration, strong, weak]: Buzz, only?: number) {
  const s = useControllers.getState()
  if (!s.rumble) return
  for (const pad of connectedPads(navigator) ?? []) {
    if (only === undefined || pad.index === only) rumble(pad, duration, strong, weak)
  }
}

/** Hand-offs and lost controllers: a short note over the board, plus rumble where it's supported. */
export function ControllerBanner({ state }: { state: GameState }) {
  const { t } = useI18n()
  const active = useControllers((s) => s.active)
  const mode = useControllers(effectiveMode)
  const seats = useControllers((s) => s.seats)
  const notice = useControllers((s) => s.notice)
  const log = useGame((s) => s.log)
  const diceStatus = useDice((s) => s.status)
  const [message, setMessage] = useState<{ key: string; text: string } | null>(null)

  const actingId = activePlayerId(state.phase)
  const lastActing = useRef(actingId)

  useEffect(() => {
    if (actingId === lastActing.current) return
    lastActing.current = actingId
    if (!active || !actingId || state.players[actingId].isBot) return
    const name = state.players[actingId].name
    const seat = seats[actingId]
    if (mode === 'shared') {
      if (state.turnOrder.filter((id) => !state.players[id].isBot).length > 1) {
        setMessage({ key: `pass-${actingId}`, text: t('pad.pass', { name }) })
      }
    } else if (seat === null) {
      setMessage({ key: `press-${actingId}`, text: t('pad.pressA', { name }) })
    } else if (seat !== undefined) {
      buzz(BUZZ_TURN, seat)
    }
  }, [actingId, active, mode, seats, state, t])

  useEffect(() => {
    if (!notice) return
    const name = state.players[notice.playerId]?.name
    if (name) setMessage({ key: `gone-${notice.key}`, text: t('pad.disconnected', { name }) })
    // Only a new notice shows; a language change doesn't bring it back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), BANNER_MS)
    return () => clearTimeout(timer)
  }, [message])

  const lastLogId = useRef(log.at(-1)?.id)
  useEffect(() => {
    const fresh = log.filter((event) => event.id > (lastLogId.current ?? -1))
    lastLogId.current = log.at(-1)?.id
    if (!active) return
    for (const event of fresh) {
      if (event.type === 'paidRent') buzz(BUZZ_RENT, seats[event.playerId] ?? undefined)
      if (event.type === 'disqualified' || event.type === 'doped' || event.type === 'sentOff') {
        buzz(BUZZ_DISQUALIFIED)
      }
    }
  }, [log, active, seats])

  useEffect(() => {
    if (active && diceStatus === 'settled') buzz(BUZZ_DICE)
  }, [diceStatus, active])

  return (
    <AnimatePresence>
      {message && (
        <motion.output
          key={message.key}
          className="pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-full border border-white/15 bg-panel px-5 py-2.5 font-semibold text-ink shadow-xl shadow-black/50"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
        >
          {message.text}
        </motion.output>
      )}
    </AnimatePresence>
  )
}
