import { board } from '@/data/board'
import type { FinanceAction } from '@/data/finance'
import type { FortuneCard, FortuneEffect, SpaceTarget } from '@/data/fortune'
import { getSpace, type Space, type SpaceId } from '@/data/spaces'
import type { Language } from '@/i18n/languages'
import { formatNumber, localize, type Text } from '@/i18n/text'

// `{<name>}` or a dotted path into it, e.g. `{amount}`, `{start.name}`, `{target.money}`.
const PLACEHOLDER = /\{([\w-]+(?:\.[\w-]+)*)\}/g

// Values a placeholder's first segment can refer to. Any name not in scope is read as a space id.
export type PlaceholderScope = Readonly<Record<string, unknown>>

export type Placeholder = { match: string; path: readonly string[] }

// Lists every placeholder in a text, in order of appearance.
export function parsePlaceholders(text: string): Placeholder[] {
  return [...text.matchAll(PLACEHOLDER)].map(([match, path]) => ({
    match,
    path: path.split('.'),
  }))
}

// Resolves a target known without player context; `nearest` depends on the player's position.
function staticTarget(target: SpaceTarget): SpaceId | undefined {
  if ('id' in target) return target.id
  if ('index' in target) return board.at(target.index)
}

function cardTarget(card: FortuneCard): Space | undefined {
  for (const effect of card.effects) {
    if (effect.type !== 'move') continue
    const id = staticTarget(effect.to)
    return id && getSpace(id)
  }
}

function isText(value: unknown): value is Text {
  return typeof value === 'string' || (typeof value === 'object' && value !== null && 'en' in value)
}

function lookup(scope: PlaceholderScope, [head, ...rest]: readonly string[]) {
  let value: unknown = head in scope ? scope[head] : getSpace(head as SpaceId)
  for (const key of rest) {
    value =
      typeof value === 'object' && value !== null
        ? (value as Record<string, unknown>)[key]
        : undefined
  }
  return value
}

// Replaces every placeholder with its value from the scope: numbers are formatted, texts
// localized. Throws on a placeholder that resolves to anything else.
export function resolvePlaceholders(
  text: Text,
  language: Language,
  scope: PlaceholderScope = {},
  source = 'Text',
): string {
  return localize(text, language).replace(PLACEHOLDER, (match, path: string) => {
    const value = lookup(scope, path.split('.'))
    if (typeof value === 'number') return formatNumber(value, language)
    if (isText(value)) return localize(value, language)
    throw new Error(`${source} (${language}): unresolved placeholder ${match}`)
  })
}

function isMoneyEffect(
  effect: FortuneEffect,
): effect is Extract<FortuneEffect, { type: 'payment' | 'income' }> {
  return effect.type === 'payment' || effect.type === 'income'
}

function cardScope(card: FortuneCard | FinanceAction): PlaceholderScope {
  if ('effects' in card) {
    const moneyEffect = card.effects.find(isMoneyEffect)
    return { target: cardTarget(card), amount: moneyEffect?.amount }
  }
  return { amount: card.amount }
}

// Renders a fortune card's or finance action's text in the chosen language, resolving its placeholders.
// Pass the game's Start bonus so `{start.money}` shows what it pays; without one (no game running),
// cards show the default.
export function renderCardText(
  card: FortuneCard | FinanceAction,
  language: Language,
  passStartBonus?: number,
): string {
  const source = 'id' in card ? `Card "${card.id}"` : 'Finance action'
  const scope =
    passStartBonus === undefined
      ? cardScope(card)
      : { ...cardScope(card), start: { ...getSpace('start'), money: passStartBonus } }
  return resolvePlaceholders(card.text, language, scope, source)
}

// Renders a translatable text in the chosen language, converting Markdown to HTML.
export function renderText(text: Text, language: Language): TrustedHTML {
  return localize(text, language)
    .replace(/\n/g, '<br />') // Markdown line breaks
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Markdown bold
    .replace(/\*(.*?)\*/g, '<em>$1</em>') // Markdown italic
}
