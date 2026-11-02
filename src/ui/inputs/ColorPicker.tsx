import { AnimatePresence, motion } from "motion/react"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { tv } from "tailwind-variants"
import { playerColors, type PlayerColorId } from "@/data/playerColors"
import { useI18n } from "@/i18n/useI18n"

const colorPicker = tv({
  slots: {
    trigger:
      "flex cursor-pointer rounded-xl border border-white/10 bg-panel p-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none",
    popover:
      "absolute top-full w-max left-0 z-20 mt-2 grid grid-cols-4 gap-2 rounded-xl border border-white/15 bg-field p-2 shadow-xl shadow-black/40",
    swatch:
      "relative size-8 cursor-pointer rounded-full transition-transform duration-150 has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-field",
  },
  variants: {
    selected: {
      true: { swatch: "ring-2 ring-ink ring-offset-2 ring-offset-field" },
    },
    taken: {
      true: { swatch: "pointer-events-none opacity-25" },
      false: { swatch: "hover:scale-110" },
    },
  },
})

const NONE_TAKEN: readonly PlayerColorId[] = []

export interface ColorPickerProps {
  value: PlayerColorId
  onChange: (value: PlayerColorId) => void
  // Colours other players already have; shown but not selectable.
  taken?: readonly PlayerColorId[]
  // What the trigger shows, usually the player's token in the current colour.
  children: ReactNode
  "aria-label"?: string
}

// Native radios inside the popover, like SegmentedControl: arrow keys move between free
// colours and preview them live; clicking a colour, Enter, Escape or clicking outside
// closes it.
export function ColorPicker({
  value,
  onChange,
  taken = NONE_TAKEN,
  children,
  "aria-label": ariaLabel,
}: ColorPickerProps) {
  const { text } = useI18n()
  const name = useId()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  // Arrow keys also fire click on the radio they land on; this tells those apart from a
  // real click, so arrowing through colours previews them without closing the popover.
  const usingKeyboard = useRef(false)
  const { trigger: triggerClass, popover, swatch } = colorPicker()

  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLInputElement>("input:checked")?.focus()
    const onPointerDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  const close = () => {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div ref={root} className="relative shrink-0">
      <button
        ref={trigger}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={triggerClass()}
      >
        {children}
      </button>

      <AnimatePresence>
        {open && (
          <motion.fieldset
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            aria-label={ariaLabel}
            onPointerDown={() => {
              usingKeyboard.current = false
            }}
            className={popover()}
          >
            {playerColors.map((color) => {
              const isTaken = color.id !== value && taken.includes(color.id)

              return (
                <label
                  key={color.id}
                  title={text(color.name)}
                  className={swatch({ selected: color.id === value, taken: isTaken })}
                  style={{ backgroundColor: color.hex }}
                >
                  <input
                    type="radio"
                    name={name}
                    value={color.id}
                    checked={color.id === value}
                    disabled={isTaken}
                    onChange={() => onChange(color.id)}
                    onClick={() => {
                      if (!usingKeyboard.current) close()
                    }}
                    onKeyDown={(e) => {
                      usingKeyboard.current = true
                      if (e.key === "Escape" || e.key === "Enter") {
                        e.preventDefault()
                        close()
                      }
                    }}
                    aria-label={text(color.name)}
                    className="sr-only"
                  />
                </label>
              )
            })}
          </motion.fieldset>
        )}
      </AnimatePresence>
    </div>
  )
}
