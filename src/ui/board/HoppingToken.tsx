import { motion, useAnimate } from 'motion/react'
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { board } from '@/data/board'
import { TOKEN_FLY_MS, TOKEN_HOP_MS } from '@/ui/motion'

const HOP_S = TOKEN_HOP_MS / 1000
// How high a token jumps on each hop, as a share of its own size.
const HOP_HEIGHT = 0.45
const LAND_S = 0.38
const FLY_HEIGHT = 3

interface HoppingTokenProps {
  // Board index the token is shown on; each change is one hop.
  position: number
  // True once the shown position is the real one, so this hop is the landing.
  arrived: boolean
  // Sent somewhere rather than hopping there: the token flies the whole way in one arc.
  flying?: boolean
  size: number
  // Grid placement and the offset that keeps tokens sharing a tile apart.
  style: CSSProperties
  children: ReactNode
}

// A token in the board's token layer. Moving to another grid cell glides it there (layout
// animation) while the inner element jumps in an arc; the last hop lands with a squash.
export function HoppingToken({
  position,
  arrived,
  flying = false,
  size,
  style,
  children,
}: HoppingTokenProps) {
  const [scope, animate] = useAnimate()
  // Where the token last hopped from; it starts where the token already stands, so the
  // first render animates nothing.
  const lastPosition = useRef(position)

  useEffect(() => {
    if (lastPosition.current === position) return
    const steps = Math.abs(position - lastPosition.current)
    lastPosition.current = position
    if (flying && Math.min(steps, board.length - steps) > 1) {
      animate(
        scope.current,
        { y: [0, -size * FLY_HEIGHT, 0], scale: [1, 1.5, 1] },
        { duration: TOKEN_FLY_MS / 1000, ease: 'easeInOut' },
      )
    } else if (arrived) {
      animate(
        scope.current,
        {
          y: [-size * HOP_HEIGHT, 0, -size * 0.12, 0],
          scaleX: [1, 1.22, 0.94, 1],
          scaleY: [1, 0.78, 1.06, 1],
        },
        { duration: LAND_S, times: [0, 0.35, 0.7, 1], ease: 'easeOut' },
      )
    } else {
      animate(
        scope.current,
        { y: [0, -size * HOP_HEIGHT, 0], scale: [1, 1.1, 1] },
        { duration: HOP_S, ease: 'easeInOut' },
      )
    }
  }, [position, arrived, flying, size, animate, scope])

  return (
    <motion.div
      layout="position"
      exit={{ opacity: 0, scale: 0.2, rotate: 25 }}
      transition={{
        layout: flying
          ? { duration: TOKEN_FLY_MS / 1000, ease: 'easeInOut' }
          : { duration: HOP_S, ease: 'linear' },
        default: { duration: 0.5 },
      }}
      className="place-self-center"
      style={style}
    >
      <div ref={scope} style={{ transformOrigin: '50% 100%' }}>
        {children}
      </div>
    </motion.div>
  )
}
