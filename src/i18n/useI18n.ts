import { useMemo } from 'react'
import { useLanguage } from '@/store/language'
import type { MessageKey } from './messages/en'
import { formatNumber, localize, type Text } from './text'
import { translate, type MessageParams } from './translate'

export function useI18n() {
  const language = useLanguage((s) => s.language)

  return useMemo(
    () => ({
      language,
      // UI string from the message files.
      t: (key: MessageKey, params?: MessageParams) => translate(language, key, params),
      // Translatable text from the game data.
      text: (text: Text) => localize(text, language),
      number: (value: number) => formatNumber(value, language),
      money: (amount: number) => translate(language, 'money', { amount }),
    }),
    [language],
  )
}
