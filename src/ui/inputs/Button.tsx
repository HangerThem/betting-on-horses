import { motion, type HTMLMotionProps } from "motion/react"
import { tv, type VariantProps } from "tailwind-variants"

const button = tv({
  base: "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-medium select-none transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-30",
  variants: {
    variant: {
      // The main call to action, one per view: Roll, Start, Buy.
      primary:
        "bg-accent font-semibold text-white shadow-lg shadow-accent/40 hover:bg-accent-start disabled:shadow-none",
      secondary: "border border-white/10 bg-panel text-ink hover:bg-field",
      // Closes a step: Done, Confirm, End turn.
      confirm: "bg-ink font-semibold text-page hover:bg-white",
      // Secondary actions sitting on the felt, e.g. inside the auction sheet.
      felt: "border border-white/10 bg-felt-deepest/70 text-ink hover:bg-felt-deepest",
      // Small preset amount on the felt, e.g. a quick bid.
      chip: "border border-felt-text/25 bg-felt/40 font-semibold tabular-nums text-ink hover:bg-felt/70",
      destructive:
        "border border-loss/45 bg-loss/10 font-semibold text-loss hover:bg-loss/20",
      // Can't be used right now; `locked` on the button says why on hover.
      locked: "cursor-not-allowed border border-dashed border-white/15 text-muted",
      dashed:
        "border border-dashed border-white/15 text-neutral-300 hover:border-white/30 hover:bg-white/5",
      // Frosted pill that floats over the page.
      glass:
        "rounded-full border border-white/10 bg-neutral-900/70 text-neutral-300 backdrop-blur-sm hover:text-neutral-100",
      ghost: "text-neutral-300 hover:bg-white/5 hover:text-neutral-100",
    },
    size: {
      small: "px-2.5 py-1.5 text-xs",
      medium: "px-4 py-2 text-sm",
      large: "px-5 py-2.5 text-base",
    },
    cover: {
      full: "w-full",
      fit: "w-fit",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "medium",
    cover: "fit",
  },
})

type ButtonProps = HTMLMotionProps<"button"> &
  VariantProps<typeof button> & {
    // Why the action isn't available. Shows the locked style and this text on hover,
    // and the button does nothing; unlike `disabled`, it stays visible and focusable.
    locked?: string
  }

export function Button({
  variant,
  size,
  cover,
  className,
  type = "button",
  locked,
  onClick,
  children,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      whileHover={locked ? undefined : { scale: 1.02 }}
      whileTap={locked ? undefined : { scale: 0.97 }}
      type={type}
      title={locked}
      aria-disabled={locked ? true : undefined}
      onClick={locked ? undefined : onClick}
      className={button({ variant: locked ? "locked" : variant, size, cover, className })}
      {...props}
    >
      {children}
    </motion.button>
  )
}
