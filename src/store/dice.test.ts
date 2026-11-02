import { beforeEach, describe, expect, it } from 'vitest'
import { useDice } from './dice'

const throwOf = { values: [2, 2], seed: 1 }

describe('useDice parking', () => {
  beforeEach(() => useDice.setState({ status: 'idle', parked: false }))

  it('parks the dice when the throw is dismissed, leaving the table free', () => {
    const { roll, settle, dismiss } = useDice.getState()
    roll(throwOf)
    settle()
    dismiss()
    expect(useDice.getState()).toMatchObject({ status: 'idle', parked: true })
  })

  it('stops parking on request and when the next throw starts', () => {
    const { roll, dismiss, unpark } = useDice.getState()
    dismiss()
    unpark()
    expect(useDice.getState().parked).toBe(false)

    dismiss()
    roll(throwOf)
    expect(useDice.getState()).toMatchObject({ status: 'rolling', parked: false })
  })
})
