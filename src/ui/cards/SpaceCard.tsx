import type { ReactNode } from 'react'
import type { CoachId } from '@/data/coaches'
import type { HorseId } from '@/data/horses'
import { getSpace, type SpaceId } from '@/data/spaces'
import type { UtilityId } from '@/data/utilities'
import type { OwnableId } from '@/game/gameState'
import { CoachCard } from './CoachCard'
import { HorseCard } from './HorseCard'
import { UtilityCard } from './UtilityCard'

export function SpaceCard({ id }: { id: OwnableId }) {
  const space = getSpace(id as SpaceId)
  if (space.type === 'horse') return <HorseCard horseId={id as HorseId} />
  if (space.type === 'coach') return <CoachCard coachId={id as CoachId} />
  return <UtilityCard utilityId={id as UtilityId} />
}

/** A card has a fixed size; this draws one at four fifths of it, to fit the board's centre. */
export function CentreCard({ children }: { children: ReactNode }) {
  return (
    <div className="h-[22.4rem] w-[16.4rem] shrink-0 max-md:h-[14rem] max-md:w-[10.25rem]">
      <div className="origin-top-left scale-80 max-md:scale-50">{children}</div>
    </div>
  )
}
