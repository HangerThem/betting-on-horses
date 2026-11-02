import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect } from 'react'
import { useI18n } from '@/i18n/useI18n'
import { MONEY_COUNT_MS } from '@/ui/motion'

// An amount in the money type that counts to its new value whenever it changes.
export function Money({ amount, className = '' }: { amount: number; className?: string }) {
  const { money } = useI18n()
  const value = useMotionValue(amount)
  const text = useTransform(value, (v) => money(Math.round(v)))

  useEffect(() => {
    const controls = animate(value, amount, { duration: MONEY_COUNT_MS / 1000, ease: 'easeOut' })
    return () => controls.stop()
  }, [amount, value])

  return <motion.span className={`type-money ${className}`}>{text}</motion.span>
}
