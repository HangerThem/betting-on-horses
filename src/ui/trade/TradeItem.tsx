import { motion } from 'motion/react'

/** Something that can go into a trade: selected, available, or locked with its note saying why. */
export function TradeItem({
  name,
  note,
  color,
  selected,
  locked,
  onToggle,
}: {
  name: string
  note: string
  color: string
  selected: boolean
  locked: boolean
  onToggle: () => void
}) {
  return (
    <motion.button
      type="button"
      animate={{ scale: selected ? [1, 1.03, 1] : 1 }}
      whileTap={locked ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.2 }}
      aria-pressed={selected}
      disabled={locked}
      onClick={onToggle}
      className={`relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
        locked
          ? 'cursor-not-allowed border-dashed border-white/10 opacity-55'
          : selected
            ? 'cursor-pointer border-accent bg-accent/15'
            : 'cursor-pointer border-white/10 bg-panel hover:bg-field'
      }`}
    >
      <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`truncate type-name ${locked ? 'text-muted' : 'text-ink'}`}>{name}</span>
        <span className="truncate text-xs text-muted">{note}</span>
      </span>
      {selected && (
        <span className="text-ink" aria-hidden>
          ✓
        </span>
      )}
    </motion.button>
  )
}
