import { describe, expect, it } from 'vitest'
import { board } from './board'
import { fortuneCards } from './fortune'
import { allSpaces, type SpaceType } from './spaces'

describe('game data', () => {
  it('has globally unique space ids', () => {
    const ids = allSpaces.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('places every space on the board exactly once', () => {
    expect(board.toSorted()).toEqual(allSpaces.map((s) => s.id).toSorted())
  })

  it('starts the board on Start', () => {
    expect(board[0]).toBe('start')
  })

  it('has unique fortune card ids', () => {
    const ids = fortuneCards.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('only targets space types and board indexes that exist', () => {
    const targets = fortuneCards.flatMap((c) =>
      c.effects.flatMap((e) => (e.type === 'move' ? [e.to] : [])),
    )
    const types = new Set<SpaceType>(allSpaces.map((s) => s.type))
    const nearest = targets.flatMap((t) => ('nearest' in t ? [t.nearest] : []))
    const indexes = targets.flatMap((t) => ('index' in t ? [t.index] : []))

    expect(nearest.filter((type) => !types.has(type))).toEqual([])
    expect(indexes.filter((index) => board.at(index) === undefined)).toEqual([])
  })
})
