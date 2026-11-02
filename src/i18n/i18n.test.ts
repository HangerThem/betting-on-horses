import { describe, expect, it } from 'vitest'
import { allSpaces } from '@/data/spaces'
import { stables } from '@/data/stables'
import { fortuneCards } from '@/data/fortune'
import { languages } from './languages'
import { en } from './messages/en'
import { cs } from './messages/cs'
import { localize } from './text'
import { translate } from './translate'

const placeholders = (s: string) => [...s.matchAll(/\{[\w.-]+\}/g)].map((m) => m[0]).toSorted()

describe('translations', () => {
  it.each(Object.keys(en) as (keyof typeof en)[])('uses the same placeholders in %s', (key) => {
    expect(placeholders(cs[key])).toEqual(placeholders(en[key]))
  })

  it('uses the same placeholders in every fortune card translation', () => {
    const mismatched = fortuneCards.filter(
      (c) => placeholders(c.text.cs).join() !== placeholders(c.text.en).join(),
    )
    expect(mismatched.map((c) => c.id)).toEqual([])
  })

  it.each(languages)('has no empty data names in %s', (language) => {
    const empty = [...allSpaces, ...stables].filter((s) => !localize(s.name, language).trim())
    expect(empty.map((s) => s.id)).toEqual([])
  })

  it('formats numbers for the language', () => {
    expect(translate('en', 'money', { amount: 4000 })).toBe('4,000')
    expect(translate('cs', 'money', { amount: 4000 })).toBe('4 000')
  })
})
