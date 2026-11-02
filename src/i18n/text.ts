import type { Language } from './languages'

// A string in every supported language.
export type Localized = Readonly<Record<Language, string>>

// Translatable data text. A plain string is the same in every language (e.g. horse names).
export type Text = string | Localized

export function localize(text: Text, language: Language): string {
  return typeof text === 'string' ? text : text[language]
}

const numberFormats = new Map<Language, Intl.NumberFormat>()

export function formatNumber(value: number, language: Language): string {
  let format = numberFormats.get(language)
  if (!format) {
    format = new Intl.NumberFormat(language)
    numberFormats.set(language, format)
  }
  return format.format(value)
}
