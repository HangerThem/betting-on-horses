import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { languages, type Language } from '@/i18n/languages'
import { translate } from '@/i18n/translate'

export type { Language }

interface LanguageState {
  language: Language
  setLanguage: (language: Language) => void
}

function browserLanguage(): Language {
  const preferred = typeof navigator === 'undefined' ? [] : navigator.languages
  for (const tag of preferred) {
    const match = languages.find((l) => tag.toLowerCase().startsWith(l))
    if (match) return match
  }
  return 'en'
}

// Remembered per browser; the first visit follows the browser's preferred languages.
export const useLanguage = create<LanguageState>()(
  persist(
    (set) => ({
      language: browserLanguage(),
      setLanguage: (language) => set({ language }),
    }),
    { name: 'language' },
  ),
)

if (typeof document !== 'undefined') {
  const syncDocument = ({ language }: LanguageState) => {
    document.documentElement.lang = language
    document.title = translate(language, 'app.title')
  }
  syncDocument(useLanguage.getState())
  useLanguage.subscribe(syncDocument)
}
