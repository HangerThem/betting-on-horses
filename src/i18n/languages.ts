export const languages = ['en', 'cs'] as const

export type Language = (typeof languages)[number]

// Shown in the language switcher, each in its own language.
export const languageNames: Record<Language, string> = {
  en: 'English',
  cs: 'Čeština',
}
