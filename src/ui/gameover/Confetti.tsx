import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'

const PIECES = 70
const SHADES = ['var(--color-card)', 'var(--color-warning)']

function scatter() {
  return Array.from({ length: PIECES }, (_, id) => ({
    id,
    left: Math.random() * 100,
    delay: Math.random() * 1.2,
    duration: 2.4 + Math.random() * 1.8,
    drift: (Math.random() - 0.5) * 160,
    spin: (Math.random() - 0.5) * 900,
    shade: Math.random(),
  }))
}

/** One fall of confetti, mostly in the winner's colour. */
export function Confetti({ color }: { color: string }) {
  const still = useReducedMotion()
  const [pieces] = useState(scatter)
  if (still) return null

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {pieces.map(({ id, left, delay, duration, drift, spin, shade }) => (
        <motion.span
          key={id}
          className="absolute -top-4 h-3 w-2 rounded-[2px]"
          style={{
            left: `${left}%`,
            backgroundColor: shade < 0.65 ? color : SHADES[shade < 0.85 ? 0 : 1],
          }}
          initial={{ y: 0, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: '105vh', x: drift, rotate: spin, opacity: [1, 1, 0] }}
          transition={{ delay, duration, ease: 'easeIn' }}
        />
      ))}
    </div>
  )
}
