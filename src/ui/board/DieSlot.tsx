import { useState } from 'react'
import { useDice } from '@/store/dice'
import { DieFace } from './DieFace'

export const DIE_SLOT_SIZE = 52

/** Where a rolled die comes to rest in the board's centre. The 3D die glides here and lies on top
 * of it (see dice/DiceScene); after a reload there's no throw to move, so a drawn die stands in. */
export function DieSlot({
  value,
  seatColor,
  rotate,
}: {
  value: number
  seatColor: string
  rotate: number
}) {
  // Decided once: the row stays a moment after the dice have gone, and must stay empty.
  const [drawn] = useState(() => {
    const { status, parked } = useDice.getState()
    return status === 'idle' && !parked
  })
  return (
    <span data-die-slot data-die-tilt={rotate} className="block size-13 shrink-0">
      {drawn && (
        <DieFace value={value} size={DIE_SLOT_SIZE} rotate={rotate} seatColor={seatColor} />
      )}
    </span>
  )
}
