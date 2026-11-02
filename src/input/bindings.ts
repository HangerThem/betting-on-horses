import { STANDARD_LAYOUT, type ButtonLayout, type PadButton } from './pad'

// What the remappable buttons do. Confirm, back, moving focus and Menu are fixed, so nobody gets
// locked out. Pairs move together: a pair always has its lower and raise, or previous and next.

export type SingleAction = 'stable' | 'trade' | 'log'
export type PairAction = 'tabs' | 'amounts'
export type Pair = 'bumpers' | 'triggers'

export type Bindings = Record<SingleAction, PadButton> & Record<PairAction, Pair>

export const DEFAULT_BINDINGS: Bindings = {
  stable: 'x',
  trade: 'y',
  log: 'select',
  tabs: 'bumpers',
  amounts: 'triggers',
}

export const PAIR_BUTTONS: Record<Pair, [PadButton, PadButton]> = {
  bumpers: ['lb', 'rb'],
  triggers: ['lt', 'rt'],
}

const SINGLE_CHOICES: ReadonlySet<PadButton> = new Set(['x', 'y', 'select'])

export type BindableAction = SingleAction | PairAction

const isPair = (action: BindableAction): action is PairAction =>
  action === 'tabs' || action === 'amounts'

function pairOf(button: PadButton): Pair | null {
  if (button === 'lb' || button === 'rb') return 'bumpers'
  if (button === 'lt' || button === 'rt') return 'triggers'
  return null
}

/** Puts an action on a pressed button. Whatever was on it swaps to the action's old button, so
 * every action always has one. Null if that button can't take this action. */
export function rebind(
  bindings: Bindings,
  action: BindableAction,
  button: PadButton,
): Bindings | null {
  if (isPair(action)) {
    const pair = pairOf(button)
    if (!pair) return null
    const other: PairAction = action === 'tabs' ? 'amounts' : 'tabs'
    const old = bindings[action]
    if (old === pair) return bindings
    return { ...bindings, [action]: pair, [other]: old }
  }
  if (!SINGLE_CHOICES.has(button)) return null
  const old = bindings[action]
  if (old === button) return bindings
  const next = { ...bindings, [action]: button }
  for (const single of ['stable', 'trade', 'log'] as const) {
    if (single !== action && bindings[single] === button) next[single] = old
  }
  return next
}

export type PadCommand =
  | 'stable'
  | 'trade'
  | 'log'
  | 'tabPrev'
  | 'tabNext'
  | 'amountDown'
  | 'amountUp'

/** What a remappable button does right now, if anything. */
export function commandFor(bindings: Bindings, button: PadButton): PadCommand | null {
  if (bindings.stable === button) return 'stable'
  if (bindings.trade === button) return 'trade'
  if (bindings.log === button) return 'log'
  const [tabPrev, tabNext] = PAIR_BUTTONS[bindings.tabs]
  if (button === tabPrev) return 'tabPrev'
  if (button === tabNext) return 'tabNext'
  const [down, up] = PAIR_BUTTONS[bindings.amounts]
  if (button === down) return 'amountDown'
  if (button === up) return 'amountUp'
  return null
}

/** The order "Set up this controller" asks for buttons in. */
export const SETUP_ORDER: readonly PadButton[] = [
  'a',
  'b',
  'x',
  'y',
  'lb',
  'rb',
  'lt',
  'rt',
  'select',
  'start',
  'up',
  'down',
  'left',
  'right',
]

export type SetupProgress = { id: string; step: number; layout: ButtonLayout }

export const startSetup = (id: string): SetupProgress => ({
  id,
  step: 0,
  layout: { ...STANDARD_LAYOUT },
})

/** Takes the raw button just pressed for the current step. */
export function recordSetup(setup: SetupProgress, rawIndex: number): SetupProgress {
  const name = SETUP_ORDER[setup.step]
  return { ...setup, step: setup.step + 1, layout: { ...setup.layout, [name]: rawIndex } }
}

export const setupDone = (setup: SetupProgress) => setup.step >= SETUP_ORDER.length
