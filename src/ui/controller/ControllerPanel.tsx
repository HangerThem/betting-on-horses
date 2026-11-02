import { PAIR_BUTTONS } from '@/input/bindings'
import { useI18n } from '@/i18n/useI18n'
import { useControllers } from '@/store/controllers'
import { Panel } from '@/ui/layout/Panel'
import { DpadGlyph, PadGlyph } from './PadGlyph'

/** The controls that aren't on a button already, while a controller is what's being used. */
export function ControllerPanel() {
  const active = useControllers((s) => s.active)
  return active ? <ControllerPanelPreview /> : null
}

/** The panel itself, shown whether or not a controller is in use. */
export function ControllerPanelPreview() {
  const { t } = useI18n()
  const bindings = useControllers((s) => s.bindings)
  const swap = useControllers((s) => s.swapConfirm)
  const [prev, next] = PAIR_BUTTONS[bindings.tabs]

  return (
    <Panel title={t('pad.panel')}>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 px-1 text-xs text-muted">
        <li className="flex items-center gap-2">
          <PadGlyph button="rs" />
          {t('pad.panelInspect')}
        </li>
        <li className="flex items-center gap-2">
          <PadGlyph button="rs" />
          {t('pad.panelCard')}
        </li>
        <li className="flex items-center gap-2">
          <span className="flex gap-0.5">
            <PadGlyph button={prev} />
            <PadGlyph button={next} />
          </span>
          {t('pad.panelTabs')}
        </li>
        <li className="flex items-center gap-2">
          <PadGlyph button={bindings.log} />
          {t('pad.panelLog')}
        </li>
        <li className="flex items-center gap-2">
          <PadGlyph button={swap ? 'a' : 'b'} />
          {t('pad.panelBack')}
        </li>
        <li className="flex items-center gap-2">
          <DpadGlyph />
          {t('pad.panelFocus')}
        </li>
      </ul>
    </Panel>
  )
}
