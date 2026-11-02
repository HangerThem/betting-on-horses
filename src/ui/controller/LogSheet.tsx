import type { GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { useControllers } from '@/store/controllers'
import { useGame } from '@/store/game'
import { LogLine } from '@/ui/feedback/LogLine'
import { Button } from '@/ui/inputs/Button'
import { Sheet, SheetFooter, SheetHeader, SheetTitle } from '@/ui/layout/Sheet'

const MOVES = 50
const close = () => useControllers.getState().set({ logOpen: false })

/** The table log, large, for the player who can't scroll the panel with a pointer. */
export function LogSheet({ state }: { state: GameState }) {
  const { t } = useI18n()
  const open = useControllers((s) => s.logOpen)
  const log = useGame((s) => s.log)

  return (
    <Sheet open={open} onDismiss={close} anyone className="max-w-xl">
      <SheetHeader>
        <SheetTitle>{t('log.title')}</SheetTitle>
      </SheetHeader>
      <ol className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6">
        {log.length === 0 && <li className="text-sm text-muted">{t('log.empty')}</li>}
        {log
          .slice(-MOVES)
          .toReversed()
          .map((event) => (
            <li key={event.id}>
              <LogLine event={event} state={state} />
            </li>
          ))}
      </ol>
      <SheetFooter>
        <span />
        <Button variant="confirm" size="large" padDefault onClick={close}>
          {t('pad.done')}
        </Button>
      </SheetFooter>
    </Sheet>
  )
}
