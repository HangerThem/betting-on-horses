import { motion } from 'motion/react'

/** One line stating a deal: who gives what, and how it compares at face value. */
export function SummaryStrip({
  leftLabel,
  left,
  rightLabel,
  right,
  value,
}: {
  leftLabel: string
  left: string
  rightLabel: string
  right: string
  value: string
}) {
  return (
    <div className="m-6 mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-white/10 bg-field/40 px-4 py-3 text-sm">
      <span className="text-muted">{leftLabel}</span>
      <span className="font-semibold text-ink">{left}</span>
      <span className="text-muted" aria-hidden>
        ⇄
      </span>
      <span className="text-muted">{rightLabel}</span>
      <span className="font-semibold text-ink">{right}</span>
      <motion.span
        key={value}
        className="ml-auto text-muted"
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {value}
      </motion.span>
    </div>
  )
}
