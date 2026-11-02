import { motion } from "motion/react"
import { useId, type ReactNode } from "react"
import { tv } from "tailwind-variants"

const segmentedControl = tv({
  slots: {
    root: "inline-flex shrink-0 border border-neutral-700 bg-neutral-800 p-1",
    segment:
      "relative flex flex-1 cursor-pointer items-center justify-center font-medium whitespace-nowrap transition-colors duration-200 select-none has-focus-visible:ring-2 has-focus-visible:ring-accent",
    pill: "absolute inset-0 bg-neutral-50 shadow-md",
    label: "relative",
  },
  variants: {
    selected: {
      true: { segment: "text-neutral-900" },
      false: { segment: "text-neutral-400 hover:text-neutral-50" },
    },
    rounded: {
      none: { root: "rounded-none", pill: "rounded-none" },
      sm: { root: "rounded-sm", pill: "rounded-sm" },
      md: { root: "rounded-md", pill: "rounded-sm" },
      lg: { root: "rounded-lg", pill: "rounded-md" },
      xl: { root: "rounded-xl", pill: "rounded-lg" },
      full: { root: "rounded-full", pill: "rounded-full" },
    },
    size: {
      small: { segment: "px-2 py-1 text-xs" },
      medium: { segment: "px-3 py-2 text-sm" },
      large: { segment: "px-4 py-3 text-base" },
    },
  },
})

const defaultGetLabel = (option: string): ReactNode => option

export interface SegmentedControlProps<T extends string> {
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  getLabel?: (option: T) => ReactNode
  "aria-label"?: string
  className?: string
  size?: "small" | "medium" | "large"
  rounded?: "none" | "sm" | "md" | "lg" | "xl" | "full"
}

// Native radios underneath, so arrow keys, tab order and screen readers
// behave like a real radio group for free.
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  getLabel = defaultGetLabel,
  "aria-label": ariaLabel,
  className,
  size = "medium",
  rounded = "xl",
}: SegmentedControlProps<T>) {
  const id = useId()
  const { root, segment, pill, label } = segmentedControl()

  return (
    <fieldset aria-label={ariaLabel} className={root({ className, rounded })}>
      {options.map((option) => {
        const isSelected = option === value

        return (
          <label
            key={option}
            className={segment({ selected: isSelected, size })}
          >
            <input
              type="radio"
              name={id}
              value={option}
              checked={isSelected}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {isSelected && (
              <motion.span
                layoutId={id}
                aria-hidden
                className={pill({ rounded })}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            )}
            <span className={label()}>{getLabel(option)}</span>
          </label>
        )
      })}
    </fieldset>
  )
}
