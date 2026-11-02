import type { Language } from './languages'
import { cs } from './messages/cs'
import { en, type MessageKey, type Messages } from './messages/en'
import { formatNumber } from './text'

const messages: Record<Language, Messages> = { en, cs }

export type MessageParams = Record<string, string | number>

export function translate(language: Language, key: MessageKey, params?: MessageParams): string {
  const template = messages[language][key]
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    if (value === undefined) return match
    return typeof value === 'number' ? formatNumber(value, language) : value
  })
}
