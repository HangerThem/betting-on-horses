import { nearestInDirection, type Box, type Direction } from './spatial'

// Focus for a controller. It moves the page's real focus, so A can simply click what's focused.

const FOCUSABLE =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

/** What input is limited to: the top sheet, a moment waiting on the board's centre, or the page. */
export function focusScope(): ParentNode {
  const dialogs = document.querySelectorAll<HTMLElement>('dialog[open]')
  if (dialogs.length > 0) return dialogs[dialogs.length - 1]
  return document.querySelector('[data-pad-scope]') ?? document.body
}

export const inDialog = () => focusScope() instanceof HTMLDialogElement

// Native radios are hidden visually, so the label is where they really are.
const boxOf = (el: Element) => (el.matches('input[type=radio]') ? (el.closest('label') ?? el) : el)

function isVisible(el: Element): boolean {
  const rect = boxOf(el).getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return false
  return getComputedStyle(el).visibility !== 'hidden'
}

export function focusables(scope: ParentNode = focusScope()): HTMLElement[] {
  return [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(isVisible)
}

function focusEl(el: HTMLElement) {
  el.focus()
  boxOf(el).scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

export function defaultTarget(scope: ParentNode = focusScope()): HTMLElement | null {
  const marked = [...scope.querySelectorAll<HTMLElement>('[data-focus-default]')].filter(isVisible)
  const usable = marked.find((el) => !(el as HTMLButtonElement).disabled)
  if (usable) return usable
  return focusables(scope).find((el) => !el.matches('input:not([type=radio]), textarea')) ?? null
}

/** Whether focus is on something usable where input currently goes. */
export function focusIsHome(scope: ParentNode = focusScope()): boolean {
  const el = document.activeElement as HTMLElement | null
  if (!el || el === document.body || !scope.contains(el)) return false
  return !(el as HTMLButtonElement).disabled && isVisible(el)
}

/** Puts focus somewhere useful when it has been lost: a sheet closed, a button went away. On the
 * bare page, only to its main action, so it doesn't land on the header. */
export function keepFocus() {
  const scope = focusScope()
  if (focusIsHome(scope)) return
  const marked =
    scope === document.body
      ? scope.querySelector<HTMLElement>('[data-focus-default]:not(:disabled)')
      : defaultTarget(scope)
  if (marked && isVisible(marked)) focusEl(marked)
}

/** Moves to the next focusable that way, or scrolls if there's nothing there. */
export function moveFocus(dir: Direction) {
  const scope = focusScope()
  const items = focusables(scope)
  const current = document.activeElement as HTMLElement | null
  if (!current || !items.includes(current)) {
    const first = defaultTarget(scope) ?? items[0]
    if (first) focusEl(first)
    return
  }
  const others = items.filter((el) => el !== current)
  const boxes: Box[] = others.map((el) => boxOf(el).getBoundingClientRect())
  const next = nearestInDirection(boxOf(current).getBoundingClientRect(), boxes, dir)
  if (next >= 0) focusEl(others[next])
  else if (dir === 'up' || dir === 'down') scrollWithin(current, dir === 'up' ? -120 : 120)
}

function scrollableAround(el: Element | null): Element | null {
  for (let at = el; at; at = at.parentElement) {
    const { overflowY } = getComputedStyle(at)
    if ((overflowY === 'auto' || overflowY === 'scroll') && at.scrollHeight > at.clientHeight) {
      return at
    }
  }
  return null
}

export function scrollWithin(from: Element | null, by: number) {
  scrollableAround(from)?.scrollBy({ top: by })
}

/** Scrolls the open sheet's first long list, for when nothing in it can take focus. */
export function scrollScope(by: number) {
  const scope = focusScope()
  if (!(scope instanceof HTMLElement)) return
  const list = [...scope.querySelectorAll('*')].find((el) => scrollableAround(el) === el)
  list?.scrollBy({ top: by })
}

/** Next or previous tab or category in the current scope. */
export function stepTab(by: 1 | -1) {
  const tabs = [...focusScope().querySelectorAll<HTMLElement>('[role=tab], [data-pad-tab]')].filter(
    (el) => !(el as HTMLButtonElement).disabled,
  )
  if (tabs.length === 0) return
  const current = tabs.findIndex(
    (el) =>
      el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true',
  )
  const next = tabs[(Math.max(current, 0) + by + tabs.length) % tabs.length]
  next.click()
  focusEl(next)
}

// React watches an input's value through its own setter, so going through the native one is what
// makes this an ordinary change to it.
export function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

const AMOUNT = 'input[inputmode=numeric]:not(:disabled)'

/** Raises or lowers the focused amount, or the scope's first. Never below zero. */
export function stepAmount(by: number) {
  const active = document.activeElement
  const input =
    active instanceof HTMLInputElement && active.matches(AMOUNT)
      ? active
      : focusScope().querySelector<HTMLInputElement>(AMOUNT)
  if (!input) return
  const value = Number(input.value.replace(/\D/g, '')) || 0
  setInputValue(input, String(Math.max(0, value + by)))
}
