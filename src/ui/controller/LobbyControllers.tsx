import { useEffect } from 'react'
import { MAX_PADS } from '@/input/loop'
import { useI18n } from '@/i18n/useI18n'
import { effectiveMode, useControllers } from '@/store/controllers'
import { Button } from '@/ui/inputs/Button'
import { SegmentedControl } from '@/ui/inputs/SegmentedControl'
import { ControllerSheet } from './ControllerSheet'
import { PadGlyph } from './PadGlyph'

type Seat = { id: string; name: string }

/** The lobby's Controllers section: how they're shared, and who has which. Stays out of the way
 * until the browser has shown a controller, which takes a button press on it. */
export function LobbyControllers({ seats }: { seats: Seat[] }) {
  const { t } = useI18n()
  const s = useControllers()
  const mode = effectiveMode(s)
  const ids = seats.map((seat) => seat.id).join()
  const setLobbySeats = s.setLobbySeats

  useEffect(() => {
    setLobbySeats(ids ? ids.split(',') : [])
    return () => useControllers.getState().set({ lobbySeats: [] })
  }, [ids, setLobbySeats])

  if (!s.available) return null

  return (
    <section data-pad-lobby className="flex flex-col gap-3 border-t border-white/10 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="type-label text-muted">{t('pad.lobby')}</h3>
        {s.pads.length > 0 && (
          <Button variant="ghost" size="small" onClick={() => s.set({ settingsOpen: true })}>
            {t('pad.settings')}
          </Button>
        )}
      </div>

      {s.pads.length === 0 ? (
        <p className="text-sm text-muted">{t('pad.none')}</p>
      ) : (
        <>
          <SegmentedControl
            options={['shared', 'perPlayer'] as const}
            value={mode}
            getLabel={(id) => t(id === 'shared' ? 'pad.mode.shared' : 'pad.mode.perPlayer')}
            aria-label={t('pad.mode')}
            onChange={(next) => s.set({ mode: next })}
            size="small"
          />
          {mode === 'perPlayer' && (
            <ul className="flex flex-col gap-1.5">
              {seats.map((seat) => {
                const holder = s.seats[seat.id]
                return (
                  <li key={seat.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate text-ink">{seat.name}</span>
                    {holder !== undefined && holder !== null ? (
                      <span className="text-gain">
                        {t('pad.connected', {
                          n: s.pads.findIndex((pad) => pad.index === holder) + 1,
                        })}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-muted">
                        <PadGlyph button="a" />
                        {t('pad.joinPrompt')}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          {seats.length > MAX_PADS && <p className="text-xs text-muted">{t('pad.limit')}</p>}
        </>
      )}
      <ControllerSheet />
    </section>
  )
}
