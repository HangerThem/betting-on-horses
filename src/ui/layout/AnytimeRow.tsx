/** One line in a rail list: what it opens, a note, and a chevron. */
export function AnytimeRow({
  title,
  note,
  disabled,
  onClick,
}: {
  title: string
  note: string
  disabled?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-2.5 text-left transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
    >
      <span className="flex flex-col">
        <span className="text-sm font-medium text-ink">{title}</span>
        <span className="text-xs text-muted">{note}</span>
      </span>
      <span
        className="text-muted transition-transform group-enabled:group-hover:translate-x-1"
        aria-hidden
      >
        ›
      </span>
    </button>
  )
}
