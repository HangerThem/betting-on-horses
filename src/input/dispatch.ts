import { board } from '@/data/board'
import { activePlayerId } from '@/game/gameState'
import { useControllers, effectiveMode } from '@/store/controllers'
import { useGame } from '@/store/game'
import { tileInDirection } from '@/ui/board/boardGrid'
import { commandFor } from './bindings'
import type { InspectDirection, PadEvent, PadInput } from './events'
import {
  defaultTarget,
  focusScope,
  inDialog,
  moveFocus,
  scrollScope,
  setInputValue,
  stepAmount,
  stepTab,
} from './focus'
import type { PadInfo } from './loop'
import { nextName } from './names'
import type { PadButton } from './pad'
import { canAct, seatToReclaim } from './seats'
import type { Direction } from './spatial'

// What a controller's events do. It works the page like anyone else would: focusing and clicking
// what's there, so no screen has logic of its own for controllers.

const HOLD_MS = 1000
const AMOUNT_STEP = 100
const AMOUNT_HELD_STEP = 1000

const store = () => useControllers.getState()

const onGameScreen = () => document.querySelector('[data-pad-menu]') !== null
const inLobby = () => document.querySelector('[data-pad-lobby]') !== null

let holding: { el: HTMLElement; since: number } | null = null

function stopHold() {
  holding?.el.style.removeProperty('--pad-hold')
  holding = null
}

/** Fills a held button and presses it once the time is up. */
export function tickHold(now: number) {
  if (!holding) return
  const { el, since } = holding
  if (!el.isConnected) return stopHold()
  const progress = (now - since) / HOLD_MS
  el.style.setProperty('--pad-hold', String(Math.min(progress, 1)))
  if (progress >= 1) {
    stopHold()
    el.click()
  }
}

function confirm(now: number) {
  const active = document.activeElement as HTMLElement | null
  const focused =
    active && active !== document.body && focusScope().contains(active) ? active : null
  // On the bare page, A only ever means its main action, never whatever comes first in the header.
  const target =
    focused ??
    (focusScope() === document.body
      ? document.querySelector<HTMLElement>('[data-focus-default]:not(:disabled)')
      : defaultTarget())
  if (!target) return
  if (target !== focused) target.focus()
  if (target instanceof HTMLInputElement && target.dataset.padNames !== undefined) {
    setInputValue(target, nextName(target.value))
    return
  }
  if (target.dataset.padHold !== undefined && store().holdToConfirm) {
    holding = { el: target, since: now }
    return
  }
  target.click()
}

function back() {
  const s = store()
  if (s.inspect) return s.set({ inspect: null, inspectCard: false })
  const target = focusScope().querySelector<HTMLElement>('[data-pad-action=back]')
  if (target) {
    // Giving up a purchase or a bid can't be undone: the first press only goes to the button.
    if (target.dataset.padGuard !== undefined && document.activeElement !== target) {
      target.focus()
      return
    }
    target.click()
    return
  }
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
}

function toggleMenu() {
  const s = store()
  if (!onGameScreen()) return
  if (s.settingsOpen || s.logOpen || s.styleOpen) {
    return s.set({ settingsOpen: false, logOpen: false, styleOpen: false })
  }
  s.set({ menuOpen: !s.menuOpen })
}

function inspectMove(dir: Direction) {
  if (inDialog() || !onGameScreen()) return
  const s = store()
  const state = useGame.getState().state
  if (!state) return
  const acting = activePlayerId(state.phase) ?? state.turnOrder[0]
  const from = s.inspect ?? board[state.players[acting].position]
  s.set({ inspect: s.inspect ? tileInDirection(from, dir) : from, inspectCard: false })
}

const INSPECT: Record<InspectDirection, Direction> = {
  inspectUp: 'up',
  inspectDown: 'down',
  inspectLeft: 'left',
  inspectRight: 'right',
}

/** May this controller do game actions now? Also where a returning controller retakes its seat. */
function allowed(pad: number): boolean {
  if (!onGameScreen()) return true
  const dialog = focusScope()
  if (dialog instanceof HTMLElement && dialog.dataset.padAnyone !== undefined) return true
  const state = useGame.getState().state
  if (!state) return true
  const s = store()
  const actingId = activePlayerId(state.phase)
  const rights = {
    mode: effectiveMode(s),
    seats: s.seats,
    actingId,
    actingIsBot: actingId !== null && state.players[actingId].isBot,
  }
  const reclaim = seatToReclaim(pad, rights)
  if (reclaim) s.claim(reclaim, pad)
  return canAct(pad, rights)
}

function clickAction(action: string) {
  focusScope().querySelector<HTMLElement>(`[data-pad-action=${action}]:not(:disabled)`)?.click()
}

function press(pad: PadInfo, button: PadInput, repeat: boolean, now: number) {
  const s = store()

  // The lobby: A takes the next seat, B gives it back, and only then do they work the page.
  if (inLobby() && !inDialog() && effectiveMode(s) === 'perPlayer' && !repeat) {
    const seated = Object.values(s.seats).includes(pad.index)
    if (button === 'a' && !seated && s.lobbySeats.some((id) => s.seats[id] == null)) {
      return s.join(pad.index)
    }
    if (button === 'b' && seated) return s.leave(pad.index)
  }

  // Looking around is never anyone's turn to take.
  if (button === 'start') return repeat ? undefined : toggleMenu()
  if (button in INSPECT) {
    if (onGameScreen() && !inDialog()) return inspectMove(INSPECT[button as InspectDirection])
    return scrollScope(button === 'inspectUp' ? -80 : button === 'inspectDown' ? 80 : 0)
  }
  if (button === 'rs') {
    if (s.inspect && !repeat) s.set({ inspectCard: !s.inspectCard })
    return
  }
  if (button === 'b' && s.inspect) return back()

  if (!allowed(pad.index)) return

  switch (button) {
    case 'up':
    case 'down':
    case 'left':
    case 'right':
      return moveFocus(button)
    case 'a':
      return repeat ? undefined : confirm(now)
    case 'b':
      return repeat ? undefined : back()
  }

  const command = commandFor(s.bindings, button as PadButton)
  if (command === 'amountDown' || command === 'amountUp') {
    const step = repeat ? AMOUNT_HELD_STEP : AMOUNT_STEP
    return stepAmount(command === 'amountUp' ? step : -step)
  }
  if (repeat) return
  switch (command) {
    case 'stable':
    case 'trade':
      return clickAction(command)
    case 'log':
      if (onGameScreen()) s.set({ logOpen: !s.logOpen })
      return
    case 'tabPrev':
      return stepTab(-1)
    case 'tabNext':
      return stepTab(1)
  }
}

const SWAP: Partial<Record<PadInput, PadInput>> = { a: 'b', b: 'a' }

export function handlePadEvent(pad: PadInfo, event: PadEvent, now: number) {
  const s = store()
  const button = s.swapConfirm ? (SWAP[event.button] ?? event.button) : event.button

  if (event.type === 'release') {
    if (button === 'a') stopHold()
    s.set({ held: s.held.filter((name) => name !== event.button) })
    return
  }

  if (event.type === 'press') {
    document.documentElement.dataset.input = 'pad'
    s.set({
      active: true,
      lastPadId: pad.id,
      lastPadIndex: pad.index,
      held: [...s.held, event.button as PadButton],
    })
  }

  // Asking for a button: its next press answers, with B leaving things as they are.
  if (s.setup) return
  if (s.capturing) {
    if (event.type !== 'press') return
    if (event.button === 'b') s.set({ capturing: null })
    else s.capture(event.button as PadButton)
    return
  }

  press(pad, button, event.type === 'repeat', now)
}
