import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/i18n/useI18n'
import { MONEY_COUNT_MS, MONEY_FLOAT_MS } from '@/ui/motion'

// An amount in the money type that counts to its new value whenever it changes, tinted green or
// red only while it counts, with the difference floating off it. `from` counts up on arrival;
// `plain` is just the count, for amounts inside something else.
export function Money({
  amount,
  from = amount,
  plain = false,
  className = '',
  anchorId,
}: {
  amount: number
  from?: number
  plain?: boolean
  className?: string
  /** Lets coins fly to and from this balance. */
  anchorId?: string
}) {
  const { money } = useI18n()
  const value = useMotionValue(from)
  const text = useTransform(value, (v) => money(Math.round(v)))
  const shown = useRef(from)
  const [tint, setTint] = useState('')
  const [change, setChange] = useState<{ id: number; amount: number } | null>(null)

  useEffect(() => {
    // Goes by the shown value, not the ref: a remount can cancel a count that has barely begun.
    if (value.get() === amount) return
    const difference = amount - shown.current
    shown.current = amount
    if (!plain && difference !== 0) {
      setTint(difference > 0 ? 'text-gain' : 'text-loss')
      setChange((last) => ({ id: (last?.id ?? 0) + 1, amount: difference }))
    }
    const controls = animate(value, amount, {
      duration: MONEY_COUNT_MS / 1000,
      ease: 'easeOut',
      onComplete: () => setTint(''),
    })
    return () => controls.stop()
  }, [amount, value, plain])

  return (
    <span className="relative inline-block" data-money-anchor={anchorId}>
      <motion.span
        className={`transition-colors ${plain ? '' : 'type-money'} ${className} ${tint}`}
      >
        {text}
      </motion.span>
      <AnimatePresence>
        {change && (
          <motion.span
            key={change.id}
            aria-hidden
            className={`pointer-events-none absolute right-0 bottom-full type-money text-sm whitespace-nowrap ${change.amount > 0 ? 'text-gain' : 'text-loss'}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: [0, 1, 1, 0], y: -10 }}
            transition={{ duration: MONEY_FLOAT_MS / 1000, ease: 'easeOut' }}
            onAnimationComplete={() => setChange(null)}
          >
            {change.amount > 0 ? '+' : '−'}
            {money(Math.abs(change.amount))}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
