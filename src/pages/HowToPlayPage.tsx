import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { coaches } from '@/data/coaches'
import { horseMap } from '@/data/horses'
import { stableMap } from '@/data/stables'
import { utilityMap } from '@/data/utilities'
import { veterinaryMap } from '@/data/veterinaries'
import { DEFAULT_RULES_CONFIG } from '@/game/engine'
import { seasonalRacePreparationPrice } from '@/game/race'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { CentreCard, SpaceCard } from '@/ui/cards/SpaceCard'
import { guideCopy, type GuideBlock, type GuideSection, type SpaceTile } from './howToPlayCopy'

const TILES: Record<SpaceTile, { icon: string; color: string }> = {
  horse: { icon: 'horse_head.svg', color: 'var(--color-card)' },
  coach: { icon: 'stop_watch.svg', color: 'var(--color-card)' },
  utility: { icon: 'wagon_wheel.svg', color: 'var(--color-card)' },
  veterinary: { icon: 'veterinary.svg', color: 'var(--color-card)' },
  finance: { icon: 'coins.svg', color: 'var(--color-card)' },
  fortune: { icon: 'four_leaf_clover.svg', color: 'var(--color-card)' },
  start: { icon: 'start.svg', color: 'var(--color-corner-start)' },
  disqualification: { icon: 'disqualification.svg', color: 'var(--color-corner-disqualification)' },
  parking: { icon: 'free_parking.svg', color: 'var(--color-corner-parking)' },
  doping: { icon: 'doping.svg', color: 'var(--color-corner-doping)' },
}

const NOTE_TONE = {
  accent: 'border-accent/40 bg-accent/10',
  gain: 'border-gain/30 bg-gain/10',
  warning: 'border-warning/30 bg-warning/10',
}

function Rents({ block }: { block: Extract<GuideBlock, { kind: 'rents' }> }) {
  const { number } = useI18n()
  const horse = horseMap.get('lady-anne')!
  const color = stableMap.get(horse.stableId)!.color
  const rents = [horse.horseRentPrice, ...horse.raceProfits]
  const top = Math.max(...rents)

  return (
    <figure className="flex flex-col items-center gap-6 rounded-2xl border border-white/10 bg-panel p-5 sm:flex-row">
      <CentreCard>
        <SpaceCard id="lady-anne" />
      </CentreCard>
      <figcaption className="flex w-full min-w-0 flex-1 flex-col gap-2 text-sm">
        <ul className="flex flex-col gap-2">
          {rents.map((rent, i) => (
            <li
              key={block.labels[i]}
              className="grid grid-cols-[8rem_minmax(0,1fr)_3.5rem] items-center gap-3"
            >
              <span className={i === rents.length - 1 ? 'text-warning' : 'text-muted'}>
                {block.labels[i]}
              </span>
              <span className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${(rent / top) * 100}%`,
                    backgroundColor: i === rents.length - 1 ? 'var(--color-warning)' : color,
                  }}
                />
              </span>
              <span className="text-right font-medium text-ink tabular-nums">{number(rent)}</span>
            </li>
          ))}
        </ul>
        <span className="text-xs text-muted">
          {block.caption
            .replace('{prep}', number(horse.racePreparationPrice))
            .replace('{seasonal}', number(seasonalRacePreparationPrice(horse.id)))}
        </span>
      </figcaption>
    </figure>
  )
}

function Block({ block }: { block: GuideBlock }) {
  switch (block.kind) {
    case 'bullets':
      return (
        <ul className="flex list-disc flex-col gap-2 pl-5 text-muted marker:text-accent">
          {block.items.map(([lead, rest]) => (
            <li key={lead}>
              <strong className="font-semibold text-ink">{lead}</strong> {rest}
            </li>
          ))}
        </ul>
      )
    case 'steps':
      return (
        <ol className="flex flex-col gap-2.5 text-muted">
          {block.items.map(([lead, rest], i) => (
            <li key={lead} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-field text-xs font-semibold text-ink">
                {i + 1}
              </span>
              <span>
                <strong className="font-semibold text-ink">{lead}</strong> {rest}
              </span>
            </li>
          ))}
        </ol>
      )
    case 'note':
      return (
        <p className={`rounded-xl border px-4 py-3 text-sm text-ink ${NOTE_TONE[block.tone]}`}>
          {block.text}
        </p>
      )
    case 'spaces':
      return (
        <ul className="grid gap-2 md:grid-cols-2">
          {block.items.map(({ id, title, text }) => (
            <li key={id} className="flex gap-3 rounded-xl border border-white/10 bg-panel p-3">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: TILES[id].color }}
              >
                <img src={TILES[id].icon} alt="" className="size-8" />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <strong className="type-name text-ink">{title}</strong>
                <span className="text-sm text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      )
    case 'rents':
      return <Rents block={block} />
  }
}

function Section({ section, index }: { section: GuideSection; index: number }) {
  return (
    <section
      id={section.id}
      className="flex scroll-mt-20 flex-col gap-4 border-t border-white/10 py-9 first:border-t-0 first:pt-0"
    >
      <h2 className="flex items-baseline gap-3 type-heading text-ink">
        <span className="font-sans text-sm font-semibold text-accent tabular-nums">
          {String(index + 1).padStart(2, '0')}
        </span>
        {section.title}
      </h2>
      <p className="max-w-2xl text-muted">{section.intro}</p>
      {section.blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </section>
  )
}

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id)
      },
      { rootMargin: '-20% 0px -70% 0px' },
    )
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
    // The ids are the same in every language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join()])
  return active
}

function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

/** How to play, on its own page. Its numbers come from the rules, or the running game's. */
export function HowToPlayPage() {
  const { t, language, number } = useI18n()
  const config = useGame((s) => s.state?.config) ?? DEFAULT_RULES_CONFIG
  const inGame = useGame((s) => s.state !== null)

  const copy = useMemo(
    () =>
      guideCopy[language]({
        start: number(config.startingMoney),
        bonus: number(config.passStartBonus),
        vet1: number(veterinaryMap.get('veterinary-1')!.price),
        vet2: number(veterinaryMap.get('veterinary-2')!.price),
        coaches: coaches[0].licensePrices.map(number).join(', '),
        base: utilityMap.get('transport')!.rent.base,
        paired: utilityMap.get('transport')!.rent.paired,
      }),
    [language, number, config],
  )
  const active = useActiveSection(copy.sections.map((section) => section.id))

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 bg-page/85 px-5 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <img src="favicon.svg" alt="" className="size-7" />
          <span className="font-semibold text-ink">{t('app.title')}</span>
        </div>
        <Link
          to={inGame ? '/game' : '/'}
          className="rounded-full border border-white/10 bg-panel px-4 py-1.5 text-sm font-medium text-ink hover:bg-field"
        >
          <span className="max-sm:hidden">{inGame ? copy.back : copy.backLobby}</span>
          <span className="sm:hidden">{copy.backShort}</span>
        </Link>
      </header>

      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-5 pt-8 pb-10">
        <span className="type-label text-muted">{copy.eyebrow}</span>
        <h1 className="type-display text-ink max-md:text-[2.75rem]">
          {copy.headline[0]}
          <br />
          {copy.headline[1]}
        </h1>
        <p className="max-w-2xl text-lg text-muted">{copy.lead}</p>
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {copy.stats.map(([value, label]) => (
            <li key={label} className="rounded-xl border border-white/10 bg-panel p-4">
              <span className="block type-money text-ink">{value}</span>
              <span className="text-xs text-muted">{label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-5 pb-16 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav
          aria-label={copy.eyebrow}
          className="z-10 flex gap-1 overflow-x-auto bg-page max-lg:sticky max-lg:top-[3.75rem] max-lg:-mx-5 max-lg:px-5 max-lg:py-2 lg:sticky lg:top-20 lg:flex-col lg:self-start lg:rounded-2xl lg:border lg:border-white/10 lg:bg-panel lg:p-2"
        >
          {copy.sections.map((section, i) => (
            <button
              key={section.id}
              type="button"
              aria-current={active === section.id ? 'true' : undefined}
              onClick={() => jumpTo(section.id)}
              className={`flex shrink-0 cursor-pointer gap-3 rounded-lg px-3 py-2 text-left text-sm whitespace-nowrap transition-colors lg:whitespace-normal ${active === section.id ? 'bg-field font-medium text-ink' : 'text-muted hover:text-ink'}`}
            >
              <span className="text-muted tabular-nums max-lg:hidden">
                {String(i + 1).padStart(2, '0')}
              </span>
              {section.nav}
            </button>
          ))}
        </nav>
        <div className="min-w-0">
          {copy.sections.map((section, i) => (
            <Section key={section.id} section={section} index={i} />
          ))}
        </div>
      </div>
    </div>
  )
}
