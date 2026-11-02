const FOCUSABLE =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

// Native radios are hidden visually, so the label is where they really are.
const boxOf = (el: Element) => (el.matches('input[type=radio]') ? (el.closest('label') ?? el) : el)

function isVisible(el: Element): boolean {
  const rect = boxOf(el).getBoundingClientRect()
  return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}

export function focusables(scope: ParentNode): HTMLElement[] {
  return [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(isVisible)
}

/** Where focus starts in a sheet: its marked main action, or the first thing that isn't for typing. */
export function initialFocus(scope: ParentNode): HTMLElement | null {
  const marked = [...scope.querySelectorAll<HTMLElement>('[data-focus-default]')].find(
    (el) => isVisible(el) && !(el as HTMLButtonElement).disabled,
  )
  if (marked) return marked
  return focusables(scope).find((el) => !el.matches('input:not([type=radio]), textarea')) ?? null
}
