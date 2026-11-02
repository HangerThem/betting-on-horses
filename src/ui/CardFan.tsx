import { motion } from 'motion/react'
import { FinanceCardBack } from '@/ui/cards/FinanceCard'
import { FortuneCardBack } from '@/ui/cards/FortuneCard'
import { HorseCard } from '@/ui/cards/HorseCard'

// Each card is its full fixed size, scaled down around its centre.
const PLACED = 'absolute top-0 left-0 origin-center'

const DEAL = [
  { id: 'fortune', x: 90, y: -75, rotate: 9, scale: 0.58, card: <FortuneCardBack /> },
  { id: 'horse', x: -40, y: -50, rotate: -7, scale: 0.64, card: <HorseCard horseId="napoli" /> },
  { id: 'finance', x: 145, y: -25, rotate: 17, scale: 0.62, card: <FinanceCardBack /> },
]

/** Three cards dealt onto the table, for the lobby. */
export function CardFan() {
  return (
    <div aria-hidden className="relative h-[22rem] w-[30rem] shrink-0 select-none">
      {DEAL.map(({ id, card, ...place }, i) => (
        <motion.div
          key={id}
          className={PLACED}
          initial={{ opacity: 0, x: place.x - 260, y: place.y + 160, rotate: -30, scale: 0.4 }}
          animate={{ opacity: 1, ...place }}
          transition={{ type: 'spring', stiffness: 120, damping: 16, delay: 0.25 + i * 0.18 }}
        >
          {card}
        </motion.div>
      ))}
    </div>
  )
}
