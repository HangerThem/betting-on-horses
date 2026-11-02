import { useId, type ComponentProps } from "react"
import { tv, type VariantProps } from "tailwind-variants"

const input = tv({
  base: "rounded-xl border border-neutral-700 bg-neutral-800 text-neutral-50 transition-[color,box-shadow,border-color] duration-200 outline-none placeholder:text-neutral-500 hover:border-neutral-600 focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-30",
  variants: {
    size: {
      small: "px-2.5 py-1.5 text-xs",
      medium: "px-3 py-2 text-sm",
      large: "px-4 py-2.5 text-base",
    },
    cover: {
      full: "w-full",
      fit: "w-fit",
    },
  },
  defaultVariants: {
    size: "medium",
    cover: "full",
  },
})

type InputProps = Omit<ComponentProps<"input">, "size"> &
  VariantProps<typeof input> & {
    label?: string
  }

export function Input({
  size,
  cover,
  className,
  type = "text",
  label,
  ...props
}: InputProps) {
  const inputId = useId()

  return (
    <div className="flex flex-col gap-1 flex-1">
      {label && (
        <label className="text-sm text-neutral-400" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input
        type={type}
        className={input({ size, cover, className })}
        {...props}
        id={inputId}
      />
    </div>
  )
}
