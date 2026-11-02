import { useCallback, useState, type ReactNode } from 'react'
import type { GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useMenu } from '@/store/menu'
import { Button } from '@/ui/inputs/Button'
import { LanguageSwitch } from '@/ui/LanguageSwitch'
import { GameMenu } from './GameMenu'
import { TableStyleSheet } from '@/ui/style/TableStyleSheet'

const iconButton =
  'flex size-10 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-white/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none'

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

export function GameHeader({ state }: { state: GameState }) {
  const { t } = useI18n()
  const [styleOpen, setStyleOpen] = useState(false)
  const closeStyle = useCallback(() => setStyleOpen(false), [])
  const setMenuOpen = useMenu((s) => s.setOpen)

  return (
    <header className="flex items-center justify-between gap-4 px-5 py-3">
      <div className="flex items-center gap-3">
        <img src="favicon.svg" alt="" className="size-7" />
        <span className="font-semibold text-ink">{t('app.title')}</span>
        <span className="h-4 w-px bg-white/15" aria-hidden />
        <span className="text-sm text-muted">{t('layout.round', { round: state.round })}</span>
      </div>

      <div className="flex items-center gap-1">
        <button type="button" className={iconButton} aria-label={t('layout.rules')}>
          <Icon>
            <path d="M6 3h12v18l-6-4-6 4V3Z" />
          </Icon>
        </button>
        <button
          type="button"
          className={iconButton}
          aria-label={t('layout.skins')}
          onClick={() => setStyleOpen(true)}
        >
          <Icon>
            <path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.4-4-7.8-9-7.8Z" />
            <circle cx="7.5" cy="11" r="1" />
            <circle cx="10.5" cy="7" r="1" />
            <circle cx="15" cy="7.5" r="1" />
          </Icon>
        </button>
        <button type="button" className={iconButton} aria-label={t('layout.sound')}>
          <Icon>
            <path d="M4 9h4l5-4v14l-5-4H4V9Z" />
            <path d="M17 9a4 4 0 0 1 0 6" />
          </Icon>
        </button>
        <span className="mx-1">
          <LanguageSwitch />
        </span>
        <Button
          variant="secondary"
          size="small"
          className="rounded-full px-4"
          onClick={() => setMenuOpen(true)}
        >
          {t('layout.menu')}
        </Button>
      </div>
      <GameMenu onOpenStyle={() => setStyleOpen(true)} />
      <TableStyleSheet state={state} open={styleOpen} onClose={closeStyle} />
    </header>
  )
}
