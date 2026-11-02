import { useI18n } from '@/i18n/useI18n'
import { CardFan } from '@/ui/CardFan'
import { GameSetup } from '@/ui/GameSetup'
import { LanguageSwitch } from '@/ui/LanguageSwitch'

export function SetupPage() {
  const { t } = useI18n()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-8 py-4">
        <div className="flex items-center gap-3">
          <img src="favicon.svg" alt="" className="size-7" />
          <span className="font-semibold text-ink">{t('app.title')}</span>
        </div>
        <LanguageSwitch />
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 overflow-x-clip px-8 pb-6 max-md:px-3 lg:grid-cols-[minmax(0,1fr)_32rem]">
        <div className="flex flex-col gap-5">
          <span className="type-label text-muted">{t('lobby.eyebrow')}</span>
          <h1 className="max-w-88 type-display text-ink max-md:max-w-none max-md:text-5xl">
            {t('app.gameName')}
          </h1>
          <p className="max-w-md text-lg text-muted max-md:hidden">{t('app.description')}</p>
          <div className="max-lg:hidden">
            <CardFan />
          </div>
        </div>

        <GameSetup />
      </div>
    </div>
  )
}
