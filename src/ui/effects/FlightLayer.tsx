import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useGame } from '@/store/game'
import { MONEY_COUNT_MS } from '@/ui/motion'
import { flightFor, type Flight, type FlightEnd } from './flights'

interface Launched {
  id: number
  kind: Flight['kind']
  from: { x: number; y: number }
  to: { x: number; y: number }
}

function centreOf(end: FlightEnd): { x: number; y: number } | null {
  const selector =
    end === 'table'
      ? '[data-dice-area]'
      : end === 'held'
        ? '[data-held-cards]'
        : `[data-money-anchor="${end.player}"]`
  const box = document.querySelector(selector)?.getBoundingClientRect()
  return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null
}

/** Coins and cards travelling across the table as the log says they changed hands. It only looks
 * at moves made after it appeared, so a reload doesn't replay anything. */
export function FlightLayer() {
  const log = useGame((s) => s.log)
  const still = useReducedMotion()
  const [flights, setFlights] = useState<Launched[]>([])
  const seen = useRef(log.at(-1)?.id ?? 0)

  useEffect(() => {
    const fresh = log.filter((event) => event.id > seen.current)
    if (fresh.length === 0) {
      // A new game restarts the numbering.
      seen.current = log.at(-1)?.id ?? 0
      return
    }
    seen.current = log.at(-1)!.id
    if (still) return
    const launched = fresh.flatMap((event): Launched[] => {
      const flight = flightFor(event)
      if (!flight) return []
      const from = centreOf(flight.from)
      const to = centreOf(flight.to)
      return from && to ? [{ id: event.id, kind: flight.kind, from, to }] : []
    })
    if (launched.length > 0) setFlights((current) => [...current, ...launched])
  }, [log, still])

  const land = (id: number) => setFlights((current) => current.filter((f) => f.id !== id))

  return createPortal(
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      <AnimatePresence>
        {flights.map(({ id, kind, from, to }, i) => (
          <motion.span
            key={id}
            className={`absolute top-0 left-0 -mt-2 -ml-2 ${kind === 'money' ? 'size-4 rounded-full border-2 border-warning bg-warning/80' : 'h-5 w-4 rounded-sm border-2 border-space-fortune bg-card'} shadow-md shadow-black/50`}
            initial={{ x: from.x, y: from.y, scale: 0.6, opacity: 0 }}
            animate={{
              x: to.x,
              y: to.y,
              scale: [0.6, 1.2, 0.8],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: MONEY_COUNT_MS / 1000 + 0.15,
              ease: 'easeInOut',
              delay: i * 0.06,
            }}
            onAnimationComplete={() => land(id)}
          />
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
