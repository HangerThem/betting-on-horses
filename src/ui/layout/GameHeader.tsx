import type { ReactNode } from 'react'
import { dice } from '@/data/skins/dice'
import { felts } from '@/data/skins/felt'
import { tiles } from '@/data/skins/tile'
import { useI18n } from '@/i18n/useI18n'
import { useSkin } from '@/store/skin'
import { Button } from '@/ui/inputs/Button'
import { LanguageSwitch } from '@/ui/LanguageSwitch'

const iconButton =
  'flex size-10 cursor-pointer items-center justify-center rounded-full text-neutral-300 transition-colors hover:bg-white/5 hover:text-neutral-50 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  )
}

// The skin pickers that used to sit above the board, folded into the palette button.
function SkinMenu() {
  const { t, text } = useI18n()
  const { setDice, setFelt, setTile } = useSkin()
  const groups = [
    { id: 'felt', items: felts, set: setFelt },
    { id: 'tile', items: tiles, set: setTile },
    { id: 'dice', items: dice, set: setDice },
  ] as const

  return (
    <details className="relative">
      <summary className={`${iconButton} list-none`} aria-label={t('layout.skins')}>
        <Icon>
          <path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.4-4-7.8-9-7.8Z" />
          <circle cx="7.5" cy="11" r="1" />
          <circle cx="10.5" cy="7" r="1" />
          <circle cx="15" cy="7.5" r="1" />
        </Icon>
      </summary>
      <div className="absolute top-full right-0 z-30 mt-2 flex w-72 flex-col gap-2 rounded-xl border border-white/10 bg-neutral-900 p-2 shadow-xl shadow-black/40">
        {groups.map(({ id, items, set }) => (
          <div key={id} className="flex flex-wrap gap-1">
            {items.map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                size="small"
                onClick={() => (set as (id: string) => void)(item.id)}
              >
                {text(item.name)}
              </Button>
            ))}
          </div>
        ))}
      </div>
    </details>
  )
}

export function GameHeader({ round }: { round: number }) {
  const { t } = useI18n()

  return (
    <header className="flex items-center justify-between gap-4 px-5 py-3">
      <div className="flex items-center gap-3">
        <img src="favicon.svg" alt="" className="size-7" />
        <span className="font-semibold text-neutral-50">{t('app.title')}</span>
        <span className="h-4 w-px bg-white/15" aria-hidden />
        <span className="text-sm text-neutral-400">{t('layout.round', { round })}</span>
      </div>

      <div className="flex items-center gap-1">
        <button type="button" className={iconButton} aria-label={t('layout.rules')}>
          <Icon>
            <path d="M6 3h12v18l-6-4-6 4V3Z" />
          </Icon>
        </button>
        <SkinMenu />
        <button type="button" className={iconButton} aria-label={t('layout.sound')}>
          <Icon>
            <path d="M4 9h4l5-4v14l-5-4H4V9Z" />
            <path d="M17 9a4 4 0 0 1 0 6" />
          </Icon>
        </button>
        <span className="mx-1">
          <LanguageSwitch />
        </span>
        <Button variant="secondary" size="small" className="rounded-full px-4">
          {t('layout.menu')}
        </Button>
      </div>
    </header>
  )
}
