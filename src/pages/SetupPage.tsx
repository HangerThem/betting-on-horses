import { GameSetup } from "@/ui/GameSetup"
import { useI18n } from "@/i18n/useI18n"
import { LanguageSwitch } from "@/ui/LanguageSwitch"

export function SetupPage() {
  const { t } = useI18n()

  return (
    <div className="flex h-screen flex-col items-center justify-center py-4 gap-4">
      <div className="w-full px-4 flex items-center justify-between">
        <div />
        <LanguageSwitch />
      </div>
      <div className="flex h-screen items-center justify-center gap-40 px-20">
        <div className="flex flex-3 flex-col items-center gap-4">
          <h2 className="mb-4 text-center text-2xl font-semibold">
            {t("app.title")}
          </h2>
          <p className="text-center text-neutral-400">{t("app.description")}</p>
        </div>

        <div className="h-full flex-2">
          <GameSetup />
        </div>
      </div>
    </div>
  )
}
