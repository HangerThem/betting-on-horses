import { useState } from 'react'
import { motion } from 'motion/react'
import { CARD_FLIP_MS } from '@/ui/motion'

const BORDER = 18
const BEVEL_SIZE = BORDER * 1.5
const SIZE = 'h-112 w-82'

const BORDER_BEVELS = [
  { top: 0, left: 0, borderBottomRightRadius: 100 },
  { top: 0, right: 0, borderBottomLeftRadius: 100 },
  { bottom: 0, left: 0, borderTopRightRadius: 100 },
  { bottom: 0, right: 0, borderTopLeftRadius: 100 },
] as const

type CardProps = {
  color?: string
}

export function Card({ color = 'gray', children }: React.PropsWithChildren<CardProps>) {
  return (
    <div
      className={`relative ${SIZE} overflow-hidden rounded-2xl`}
      style={{
        backgroundColor: color,
        borderColor: color,
        borderWidth: BORDER,
        borderStyle: 'solid',
      }}
    >
      {BORDER_BEVELS.map((bevel) => (
        <div
          key={JSON.stringify(bevel)}
          className="absolute"
          style={{
            ...bevel,
            backgroundColor: color,
            width: BEVEL_SIZE,
            height: BEVEL_SIZE,
          }}
        />
      ))}

      <div className="flex h-full w-full flex-col items-center justify-center bg-neutral-50 p-2 text-neutral-950">
        {children}
      </div>
    </div>
  )
}

const hidden = {
  backfaceVisibility: 'hidden',
  WebkitBackfaceVisibility: 'hidden',
} as const

export function DoubleSidedCard({
  front,
  back,
  initiallyFlipped = false,
}: {
  front: React.ReactNode
  back: React.ReactNode
  initiallyFlipped?: boolean
}) {
  const [flipped, setFlipped] = useState(initiallyFlipped)

  return (
    <button
      type="button"
      aria-label="Flip card"
      className={`${SIZE} cursor-pointer`}
      style={{ perspective: 1200 }}
      onClick={() => setFlipped((f) => !f)}
    >
      <motion.div
        className="relative size-full"
        style={{ transformStyle: 'preserve-3d' }}
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: CARD_FLIP_MS / 1000 }}
      >
        <div className="absolute inset-0" style={hidden}>
          {front}
        </div>
        <div className="absolute inset-0" style={{ ...hidden, transform: 'rotateY(180deg)' }}>
          {back}
        </div>
      </motion.div>
    </button>
  )
}
