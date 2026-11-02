import type { SingleAction } from '@/input/bindings'
import { glyphColor, glyphLabel, resolveFamily } from '@/input/glyphs'
import type { PadButton } from '@/input/pad'
import { useControllers } from '@/store/controllers'

export type PadAction = 'confirm' | 'back' | 'menu' | SingleAction

export function usePadFamily() {
  return useControllers((s) => resolveFamily(s.prompts, s.lastPadId))
}

/** A controller button, as printed on the controller in use. */
export function PadGlyph({ button, lit = false }: { button: PadButton; lit?: boolean }) {
  const family = usePadFamily()
  const label = glyphLabel(family, button)
  const color = glyphColor(family, button)
  const round = color !== null || label.length === 1
  return (
    <span
      aria-hidden
      className={`inline-flex h-6 min-w-6 shrink-0 items-center justify-center border text-xs font-bold text-ink shadow-sm ${round ? 'rounded-full' : 'rounded-md px-1.5'} ${color ? 'border-white/20' : 'border-white/20 bg-field'} ${lit ? 'ring-2 ring-ink' : ''}`}
      style={color ? { backgroundColor: color } : undefined}
    >
      {label}
    </span>
  )
}

export function usePadActionButton(action: PadAction): PadButton {
  const swap = useControllers((s) => s.swapConfirm)
  const bindings = useControllers((s) => s.bindings)
  switch (action) {
    case 'confirm':
      return swap ? 'b' : 'a'
    case 'back':
      return swap ? 'a' : 'b'
    case 'menu':
      return 'start'
    default:
      return bindings[action]
  }
}

/** The glyph for what an action is on now. Only while a controller is what's being used. */
export function PadActionGlyph({ action }: { action: PadAction }) {
  const active = useControllers((s) => s.active)
  const button = usePadActionButton(action)
  if (!active) return null
  return <PadGlyph button={button} />
}

/** The D-pad, which has no letter on any controller. */
export function DpadGlyph() {
  return (
    <span
      aria-hidden
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-white/20 bg-field text-xs font-bold text-ink"
    >
      ✚
    </span>
  )
}
