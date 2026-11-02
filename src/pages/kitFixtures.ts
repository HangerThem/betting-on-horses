import { newGame } from '@/game/engine'
import type { GameState } from '@/game/gameState'

/** A game in round 14 with a bit of everything, for showing the real components on the kit page.
 * Fresh every call, so each sample can be put in its own state. */
export function kitGame(): GameState {
  const state = newGame(14, [
    { id: 'p1', name: 'Eva', color: 'red' },
    { id: 'p2', name: 'Tomáš', color: 'blue' },
    { id: 'p3', name: 'Jana', color: 'teal' },
    { id: 'p4', name: 'Karel', color: 'orange', isBot: true },
    { id: 'p5', name: 'Petr', color: 'purple' },
  ])
  state.round = 14
  const money = { p1: 9400, p2: 1400, p3: 12200, p4: 4300, p5: 0 }
  for (const [id, amount] of Object.entries(money)) state.players[id].money = amount

  for (const id of ['lady-anne', 'pasek', 'koran', 'coach-1'] as const) {
    state.ownership[id].ownerId = 'p1'
  }
  state.ownership['lady-anne'].raceLevel = 2
  state.ownership.pasek.raceLevel = 2
  state.ownership.koran.raceLevel = 1
  for (const id of ['neklan', 'japan', 'kostrava'] as const) state.ownership[id].ownerId = 'p2'
  state.ownership.neklan.mortgaged = true
  for (const id of ['grifel', 'mohyla', 'metal'] as const) state.ownership[id].ownerId = 'p3'
  state.ownership.mohyla.mortgaged = true
  for (const id of ['fantome', 'tara', 'furioso'] as const) state.ownership[id].ownerId = 'p4'

  state.turnOrder = ['p1', 'p2', 'p3', 'p4']
  state.eliminations = [{ playerId: 'p5', round: 12, creditorId: 'bank', raceLevel: 0 }]
  state.worthHistory = Array.from({ length: 14 }, (_, i) => ({
    round: i + 1,
    worth: {
      p1: 17000 + i * 600,
      p2: 17000 - i * 300,
      p3: 17000 + i * 900,
      p4: 17000 - i * 100,
      ...(i < 12 ? { p5: i === 11 ? 0 : 17000 - i * 1200 } : {}),
    },
  }))
  return state
}
