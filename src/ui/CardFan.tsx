import { FinanceCardBack } from '@/ui/cards/FinanceCard'
import { FortuneCardBack } from '@/ui/cards/FortuneCard'
import { HorseCard } from '@/ui/cards/HorseCard'

// Each card is its full fixed size, scaled down around its centre.
const PLACED = 'absolute top-0 left-0 origin-center'

/** Three cards dealt on the table, for the lobby. */
export function CardFan() {
  return (
    <div aria-hidden className="relative h-[22rem] w-[30rem] shrink-0 select-none">
      <div
        className={PLACED}
        style={{ transform: 'translate(90px, -75px) rotate(9deg) scale(0.58)' }}
      >
        <FortuneCardBack />
      </div>
      <div
        className={PLACED}
        style={{ transform: 'translate(-40px, -50px) rotate(-7deg) scale(0.64)' }}
      >
        <HorseCard horseId="napoli" />
      </div>
      <div
        className={PLACED}
        style={{ transform: 'translate(145px, -25px) rotate(17deg) scale(0.62)' }}
      >
        <FinanceCardBack />
      </div>
    </div>
  )
}
