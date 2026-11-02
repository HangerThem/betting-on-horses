import type { GameState } from '@/game/gameState'
import { useI18n } from '@/i18n/useI18n'
import { Panel } from '@/ui/layout/Panel'
import { PlayerRow } from '@/ui/PlayerRow'

export function PlayersPanel({ state }: { state: GameState }) {
  const { t } = useI18n()

  return (
    <Panel title={t('players.title')} className="w-full">
      <ul className="flex flex-col gap-1">
        {Object.keys(state.players).map((id) => (
          <PlayerRow key={id} state={state} playerId={id} />
        ))}
      </ul>
    </Panel>
  )
}
