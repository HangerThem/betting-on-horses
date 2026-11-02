import { describe, expect, it } from 'vitest'
import { financeCards, type FinanceAction } from '@/data/finance'
import { fortuneCards } from '@/data/fortune'
import { languages } from '@/i18n/languages'
import { parsePlaceholders, renderCardText, renderText, resolvePlaceholders } from './cardText'

const financeActions = financeCards.flatMap((card): [string, FinanceAction][] =>
  'actions' in card ? card.actions.map((a, i) => [`${card.id}#${i}`, a]) : [[card.id, card]],
)
const texts = [...fortuneCards.map((c) => [c.id, c] as const), ...financeActions]
const cases = texts.flatMap(([id, card]) => languages.map((l) => [id, l, card] as const))

describe('parsePlaceholders', () => {
  it('reads bare names and dotted paths', () => {
    expect(parsePlaceholders('Pay {amount} at {start.name}, {a-b.c.d}')).toEqual([
      { match: '{amount}', path: ['amount'] },
      { match: '{start.name}', path: ['start', 'name'] },
      { match: '{a-b.c.d}', path: ['a-b', 'c', 'd'] },
    ])
  })

  it('ignores text without placeholders', () => {
    expect(parsePlaceholders('No {} here { start.name }')).toEqual([])
  })
})

describe('resolvePlaceholders', () => {
  it('prefers the scope over spaces and walks nested paths', () => {
    const scope = { start: { name: { en: 'Begin', cs: 'Začátek' } }, n: 1234 }
    expect(resolvePlaceholders('{start.name} {n}', 'en', scope)).toBe('Begin 1,234')
  })

  it('falls back to space ids outside the scope', () => {
    expect(resolvePlaceholders('{start.money}', 'en')).toBe('600')
  })

  it('throws when a scoped name has no value', () => {
    expect(() => resolvePlaceholders('{target.name}', 'en', { target: undefined })).toThrow(
      'Text (en): unresolved placeholder {target.name}',
    )
  })
})

describe('renderCardText', () => {
  it.each(cases)('resolves every placeholder in %s (%s)', (_, language, card) => {
    expect(parsePlaceholders(renderCardText(card, language))).toEqual([])
  })

  it("shows the game's Start bonus instead of the default when given one", () => {
    const card = fortuneCards.find((c) => c.id === 'back-to-start-with-money')!
    expect(renderCardText(card, 'en')).toContain('**600**')
    expect(renderCardText(card, 'en', 1500)).toContain('**1,500**')
  })

  it('fills space and target placeholders in the chosen language', () => {
    const card = fortuneCards.find((c) => c.id === 'disqualified')!
    expect(renderText(renderCardText(card, 'en'), 'en')).toBe(
      'You are <strong>disqualified</strong>!<br />Go straight to <strong>Disqualification</strong> without collecting <strong>600</strong>.',
    )
    expect(renderText(renderCardText(card, 'cs'), 'cs')).toBe(
      'Dostáváš <strong>distanc</strong>!<br />Jdi přímo na <strong>Distanc</strong> bez získání <strong>600</strong>.',
    )
  })

  it('fills the amount of finance actions', () => {
    const card = financeCards.find((c) => c.id === 'race-tax')!
    expect('actions' in card && renderCardText(card.actions[1], 'en')).toBe(
      'Pay **4,800** for each occupied seasonal race',
    )
  })

  it('throws on an unknown placeholder', () => {
    const broken = {
      id: 'broken',
      title: { en: 'Broken', cs: 'Rozbitý' },
      text: { en: '{start.nope}', cs: '' },
      effects: [],
    }
    expect(() => renderCardText(broken, 'en')).toThrow(
      'Card "broken" (en): unresolved placeholder {start.nope}',
    )
  })
})
