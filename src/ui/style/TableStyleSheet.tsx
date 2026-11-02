import { useState, type ReactNode } from 'react'
import { dice } from '@/data/skins/dice'
import { felts } from '@/data/skins/felt'
import { tiles } from '@/data/skins/tile'
import { tokens } from '@/data/skins/token'
import { activePlayerId, type GameState } from '@/game/gameState'
import type { Text } from '@/i18n/text'
import type { MessageKey } from '@/i18n/messages/en'
import { useI18n } from '@/i18n/useI18n'
import { useSkin } from '@/store/skin'
import { Board } from '@/ui/Board'
import { DieFace } from '@/ui/board/DieFace'
import { Token } from '@/ui/board/Token'
import { Button } from '@/ui/inputs/Button'
import { Sheet, SheetFooter, SheetHeader, SheetTitle } from '@/ui/layout/Sheet'
import { playerColor } from '@/ui/playerColors'

type Category = 'felt' | 'dice' | 'tile' | 'token'

const CATEGORIES: { id: Category; title: MessageKey }[] = [
  { id: 'felt', title: 'style.felt' },
  { id: 'dice', title: 'style.dice' },
  { id: 'tile', title: 'style.tiles' },
  { id: 'token', title: 'style.tokens' },
]

const SWATCH = 'block h-11 w-14 shrink-0 overflow-hidden rounded-lg'
// The board is laid out at this size, then scaled down to the preview's width.
const BOARD_SIZE = 820
const PREVIEW_SIZE = 436
const TILE_SWATCH_COLOR = 'var(--color-stable-brown)'

function Option({
  name,
  note,
  group,
  selected,
  swatch,
  onSelect,
}: {
  group: Category
  name: Text
  note: Text
  selected: boolean
  swatch: ReactNode
  onSelect: () => void
}) {
  const { text } = useI18n()
  return (
    <label
      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors has-focus-visible:ring-2 has-focus-visible:ring-accent ${selected ? 'border-accent bg-accent/15' : 'border-white/10 bg-panel hover:bg-field'}`}
    >
      <input type="radio" name={group} checked={selected} onChange={onSelect} className="sr-only" />
      <span className="flex w-14 shrink-0 justify-center">{swatch}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold text-ink">{text(name)}</span>
        <span className="truncate text-sm text-muted">{text(note)}</span>
      </span>
      {selected && (
        <span className="px-1 text-ink" aria-hidden>
          ✓
        </span>
      )}
    </label>
  )
}

/** The table's look: felt, dice, tiles and tokens, applied as they're picked and shown on a live
 * copy of the board. */
export function TableStyleSheet({
  state,
  open,
  onClose,
}: {
  state: GameState
  open: boolean
  onClose: () => void
}) {
  const { t, text } = useI18n()
  const skin = useSkin()
  const [category, setCategory] = useState<Category>('felt')

  const seatId = activePlayerId(state.phase) ?? state.turnOrder[0]
  const seat = state.players[seatId]
  const seatHex = playerColor(state, seatId)

  const chosenName: Record<Category, Text | undefined> = {
    felt: felts.find((item) => item.id === skin.felt)?.name,
    dice: dice.find((item) => item.id === skin.dice)?.name,
    tile: tiles.find((item) => item.id === skin.tile)?.name,
    token: tokens.find((item) => item.id === skin.token)?.name,
  }

  return (
    <Sheet open={open} onDismiss={onClose} className="h-full max-h-[47rem] max-w-[70rem]">
      <SheetHeader>
        <div className="flex flex-col gap-1">
          <SheetTitle>{t('style.title')}</SheetTitle>
          <p className="text-sm text-muted">{t('style.subtitle')}</p>
        </div>
        <Button variant="secondary" size="large" aria-label={t('stable.close')} onClick={onClose}>
          ✕
        </Button>
      </SheetHeader>

      <div className="grid min-h-0 flex-1 grid-cols-[13rem_minmax(0,1fr)] divide-x divide-white/10 max-md:grid-cols-1 max-md:grid-rows-[auto_minmax(0,1fr)] max-md:divide-x-0 xl:grid-cols-[13rem_minmax(0,1fr)_30rem]">
        <div
          role="tablist"
          aria-orientation="vertical"
          className="flex flex-col gap-1 p-3 max-md:flex-row max-md:overflow-x-auto"
        >
          {CATEGORIES.map(({ id, title }) => {
            const name = chosenName[id]
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={category === id}
                onClick={() => setCategory(id)}
                className={`flex cursor-pointer flex-col rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${category === id ? 'bg-field' : 'hover:bg-white/5'}`}
              >
                <span className="font-semibold text-ink">{t(title)}</span>
                <span className="truncate text-sm text-muted">{name && text(name)}</span>
              </button>
            )
          })}
        </div>

        <div role="radiogroup" className="flex min-h-0 flex-col gap-2 overflow-y-auto p-5">
          {category === 'felt' &&
            felts.map((item) => (
              <Option
                key={item.id}
                {...item}
                group="felt"
                selected={skin.felt === item.id}
                onSelect={() => skin.setFelt(item.id)}
                swatch={<span className={SWATCH} style={{ background: item.background }} />}
              />
            ))}
          {category === 'dice' &&
            dice.map((item) => (
              <Option
                key={item.id}
                {...item}
                group="dice"
                selected={skin.dice === item.id}
                onSelect={() => skin.setDice(item.id)}
                swatch={<DieFace value={5} size={44} seatColor={seatHex} skinId={item.id} />}
              />
            ))}
          {category === 'tile' &&
            tiles.map((item) => (
              <Option
                key={item.id}
                {...item}
                group="tile"
                selected={skin.tile === item.id}
                onSelect={() => skin.setTile(item.id)}
                swatch={
                  <span
                    className={`${SWATCH} bg-card`}
                    style={item.face === 'stable' ? { background: TILE_SWATCH_COLOR } : undefined}
                  >
                    {item.face !== 'stable' && (
                      <span
                        className={`block ${item.band === 'full' ? 'h-1/3' : 'h-1'}`}
                        style={{ background: TILE_SWATCH_COLOR }}
                      />
                    )}
                  </span>
                }
              />
            ))}
          {category === 'token' &&
            tokens.map((item) => (
              <Option
                key={item.id}
                {...item}
                group="token"
                selected={skin.token === item.id}
                onSelect={() => skin.setToken(item.id)}
                swatch={<Token name={seat.name} color={seat.color} size={44} skinId={item.id} />}
              />
            ))}
        </div>

        <div className="flex flex-col items-center justify-center gap-3 p-5 max-xl:hidden">
          <div
            aria-hidden
            inert
            className="pointer-events-none overflow-hidden rounded-[0.9rem]"
            style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
          >
            <div
              className="origin-top-left"
              style={{
                width: BOARD_SIZE,
                height: BOARD_SIZE,
                transform: `scale(${PREVIEW_SIZE / BOARD_SIZE})`,
              }}
            >
              <Board state={state} preview />
            </div>
          </div>
          <p className="text-sm text-muted">{t('style.preview')}</p>
        </div>
      </div>

      <SheetFooter>
        <Button variant="secondary" size="large" onClick={skin.reset}>
          {t('style.reset')}
        </Button>
        <Button variant="confirm" size="large" data-focus-default onClick={onClose}>
          {t('stable.done')}
        </Button>
      </SheetFooter>
    </Sheet>
  )
}
