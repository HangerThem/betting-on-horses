import { describe, expect, it } from 'vitest'
import { board } from '@/data/board'
import { position, SPACES_PER_SIDE, tileInDirection } from './boardGrid'

describe('tileInDirection', () => {
  it('walks along a side', () => {
    expect(tileInDirection(board[0], 'left')).toBe(board[1])
    expect(tileInDirection(board[1], 'right')).toBe(board[0])
  })

  it('stays put at the edge of the board', () => {
    expect(tileInDirection(board[0], 'right')).toBe(board[0])
    expect(tileInDirection(board[0], 'down')).toBe(board[0])
  })

  it('crosses to the far side in the same row', () => {
    const left = board[SPACES_PER_SIDE + 3]
    const there = tileInDirection(left, 'right')
    expect(position(board.indexOf(there)).row).toBe(position(board.indexOf(left)).row)
    expect(position(board.indexOf(there)).side).toBe('right')
  })
})
