import { languages } from "@/i18n/languages"
import { useI18n } from "@/i18n/useI18n"
import { useLanguage } from "@/store/language"
import { SegmentedControl } from "./inputs/SegmentedControl"

export function LanguageSwitch() {
  const { t, language } = useI18n()
  const setLanguage = useLanguage((s) => s.setLanguage)

  return (
    <SegmentedControl
      options={languages}
      value={language}
      onChange={setLanguage}
      rounded="full"
      size="small"
      aria-label={t("language.label")}
      className="uppercase"
    />
  )
}
