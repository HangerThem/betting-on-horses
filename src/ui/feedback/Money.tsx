import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/i18n/useI18n'
import { MONEY_COUNT_MS } from '@/ui/motion'

// An amount in the money type that counts to its new value whenever it changes, tinted green or
// red only while it counts.
export function Money({ amount, className = '' }: { amount: number; className?: string }) {
  const { money } = useI18n()
  const value = useMotionValue(amount)
  const text = useTransform(value, (v) => money(Math.round(v)))
  const shown = useRef(amount)
  const [tint, setTint] = useState('')

  useEffect(() => {
    if (shown.current === amount) return
    setTint(amount > shown.current ? 'text-gain' : 'text-loss')
    shown.current = amount
    const controls = animate(value, amount, {
      duration: MONEY_COUNT_MS / 1000,
      ease: 'easeOut',
      onComplete: () => setTint(''),
    })
    return () => controls.stop()
  }, [amount, value])

  return (
    <motion.span className={`type-money transition-colors ${className} ${tint}`}>
      {text}
    </motion.span>
  )
}
