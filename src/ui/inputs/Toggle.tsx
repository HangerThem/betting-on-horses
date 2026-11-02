import { motion, type HTMLMotionProps } from "framer-motion"
import { tv, type VariantProps } from "tailwind-variants"

const toggle = tv({
  base: "inline-flex shrink-0 items-center rounded-full p-1 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer disabled:pointer-events-none disabled:opacity-30",
  variants: {
    size: {
      small: "h-5 w-9",
      medium: "h-6 w-11",
      large: "h-7 w-14",
    },
    isOn: {
      true: "justify-end bg-accent",
      false: "justify-start bg-neutral-700",
    },
  },
  defaultVariants: {
    size: "medium",
  },
})

const toggleThumb = tv({
  base: "rounded-full bg-white shadow-md",
  variants: {
    size: {
      small: "h-3 w-3",
      medium: "h-4 w-4",
      large: "h-5 w-5",
    },
  },
  defaultVariants: {
    size: "medium",
  },
})

type ToggleProps = Omit<HTMLMotionProps<"button">, "onToggle"> &
  VariantProps<typeof toggle> & {
    isOn: boolean
    onToggle: () => void
  }

export function Toggle({
  isOn,
  onToggle,
  size,
  className,
  ...props
}: ToggleProps) {
  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={isOn}
      {...props}
      onClick={onToggle}
      className={toggle({ size, isOn, className })}
    >
      <motion.span
        layout
        className={toggleThumb({ size })}
        transition={{ type: "spring", stiffness: 700, damping: 30 }}
      />
    </motion.button>
  )
}
