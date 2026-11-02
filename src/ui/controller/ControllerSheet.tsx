import type { ReactNode } from 'react'
import { PAIR_BUTTONS, SETUP_ORDER, type BindableAction } from '@/input/bindings'
import type { PromptStyle } from '@/input/glyphs'
import type { PadButton } from '@/input/pad'
import type { MessageKey } from '@/i18n/messages/en'
import { useI18n } from '@/i18n/useI18n'
import { effectiveMode, useControllers, type Sensitivity } from '@/store/controllers'
import { useGame } from '@/store/game'
import { Button } from '@/ui/inputs/Button'
import { SegmentedControl } from '@/ui/inputs/SegmentedControl'
import { Toggle } from '@/ui/inputs/Toggle'
import { Sheet, SheetFooter, SheetHeader, SheetTitle } from '@/ui/layout/Sheet'
import { DpadGlyph, PadGlyph } from './PadGlyph'

const PROMPTS: PromptStyle[] = ['auto', 'xbox', 'playstation', 'switch']
const close = () => useControllers.getState().set({ settingsOpen: false, capturing: null })

/** A control on the diagram; lights up while held, which also makes this the test screen. */
function DiagramButton({ button, x, y }: { button: PadButton; x: number; y: number }) {
  const lit = useControllers((s) => s.held.includes(button))
  return (
    <span
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      <PadGlyph button={button} lit={lit} />
    </span>
  )
}

function Diagram() {
  const up = useControllers((s) => s.held.includes('up'))
  return (
    <div className="relative mx-auto aspect-[10/6] w-full max-w-sm">
      <svg viewBox="0 0 100 60" className="size-full" aria-hidden>
        <path
          d="M22 12 Q50 7 78 12 C90 14 96 34 97 48 C98 58 88 60 82 52 L72 40 H28 L18 52 C12 60 2 58 3 48 C4 34 10 14 22 12Z"
          fill="var(--color-field)"
          stroke="rgb(255 255 255 / 0.2)"
          strokeWidth="0.5"
        />
        <circle cx="26" cy="24" r="7" fill="rgb(0 0 0 / 0.25)" />
        <circle cx="62" cy="36" r="6" fill="rgb(0 0 0 / 0.25)" />
      </svg>
      <DiagramButton button="lt" x={22} y={3} />
      <DiagramButton button="lb" x={22} y={13} />
      <DiagramButton button="rt" x={78} y={3} />
      <DiagramButton button="rb" x={78} y={13} />
      <DiagramButton button="ls" x={26} y={40} />
      <DiagramButton button="rs" x={62} y={60} />
      <span
        className={`absolute top-[60%] left-[38%] -translate-x-1/2 -translate-y-1/2 rounded-md ${up ? 'ring-2 ring-ink' : ''}`}
      >
        <DpadGlyph />
      </span>
      <DiagramButton button="select" x={42} y={28} />
      <DiagramButton button="start" x={58} y={28} />
      <DiagramButton button="y" x={78} y={27} />
      <DiagramButton button="x" x={70} y={40} />
      <DiagramButton button="b" x={86} y={40} />
      <DiagramButton button="a" x={78} y={53} />
    </div>
  )
}

function SwitchRow({
  title,
  note,
  isOn,
  onToggle,
}: {
  title: string
  note: string
  isOn: boolean
  onToggle: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-ink">{title}</span>
        <span className="text-xs text-muted">{note}</span>
      </div>
      <Toggle isOn={isOn} onToggle={onToggle} aria-label={title} />
    </div>
  )
}

function BindingRow({
  glyphs,
  title,
  note,
  action,
}: {
  glyphs: ReactNode
  title: string
  note: string
  /** What Change rebinds; without it, the row is fixed. */
  action?: BindableAction
}) {
  const { t } = useI18n()
  const capturing = useControllers((s) => s.capturing)
  const hasPad = useControllers((s) => s.pads.length > 0)
  const set = useControllers((s) => s.set)
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3">
      <span className="flex items-center gap-1">{glyphs}</span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-medium text-ink">{title}</span>
        <span className="text-xs text-muted">{note}</span>
      </span>
      {action && hasPad ? (
        <Button
          variant="secondary"
          size="small"
          aria-pressed={capturing === action}
          onClick={() => set({ capturing: capturing === action ? null : action })}
        >
          {capturing === action ? t('pad.pressButton') : t('pad.change')}
        </Button>
      ) : (
        <span className="text-xs text-muted">{t('pad.fixed')}</span>
      )}
    </li>
  )
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="type-label text-muted">{children}</h3>
}

function SetupPrompt() {
  const { t } = useI18n()
  const pads = useControllers((s) => s.pads)
  const lastPadIndex = useControllers((s) => s.lastPadIndex)
  const setup = useControllers((s) => s.setup)
  const beginSetup = useControllers((s) => s.beginSetup)
  const set = useControllers((s) => s.set)
  const pad = pads.find((other) => other.index === lastPadIndex) ?? pads[0]
  if (!pad || pad.standard) return null
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-warning/40 p-3 text-sm">
      {setup ? (
        <>
          <span className="flex items-center gap-2 text-ink">
            {t('pad.setupStep', { button: '' })}
            <PadGlyph button={SETUP_ORDER[setup.step]} />
          </span>
          <Button variant="secondary" size="small" onClick={() => set({ setup: null })}>
            {t('pad.setupCancel')}
          </Button>
        </>
      ) : (
        <>
          <span className="text-muted">{t('pad.setupNote')}</span>
          <Button variant="secondary" size="small" onClick={() => beginSetup(pad.id)}>
            {t('pad.setup')}
          </Button>
        </>
      )}
    </div>
  )
}

/** Controller settings, saved on this device. */
export function ControllerSheet() {
  const { t } = useI18n()
  const s = useControllers()
  const players = useGame((game) => game.state?.players)
  const mode = effectiveMode(s)
  const pad = s.pads.find((other) => other.index === s.lastPadIndex) ?? s.pads[0]
  const seatId = pad && Object.keys(s.seats).find((id) => s.seats[id] === pad.index)
  const seatName = seatId && players?.[seatId]?.name
  const position = pad ? s.pads.indexOf(pad) + 1 : 0
  const [tabPrev, tabNext] = PAIR_BUTTONS[s.bindings.tabs]
  const [down, up] = PAIR_BUTTONS[s.bindings.amounts]

  const prompt = (id: PromptStyle) => (
    <span className="flex flex-col items-center">
      <span className="font-semibold">{t(`pad.prompts.${id}` as MessageKey)}</span>
      <span className="text-[0.7rem] opacity-70">{t(`pad.prompts.${id}Note` as MessageKey)}</span>
    </span>
  )

  return (
    <Sheet
      open={s.settingsOpen}
      onDismiss={close}
      anyone
      className="h-full max-h-[50rem] max-w-6xl"
    >
      <SheetHeader>
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex flex-col gap-1">
            <SheetTitle>{t('pad.title')}</SheetTitle>
            <p className="text-sm text-muted">{t('pad.saved')}</p>
          </div>
          <span className="flex items-center gap-2 rounded-full bg-gain/10 px-3 py-1 text-xs font-medium text-gain">
            <span className="size-1.5 rounded-full bg-gain" aria-hidden />
            {pad
              ? seatName
                ? t('pad.connectedSeat', { n: position, name: seatName })
                : t('pad.connected', { n: position })
              : t('pad.none')}
          </span>
        </div>
        <Button variant="secondary" size="large" aria-label={t('stable.close')} onClick={close}>
          ✕
        </Button>
      </SheetHeader>

      <div className="grid min-h-0 flex-1 grid-cols-1 divide-white/10 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:divide-x">
        <div className="flex min-h-0 flex-col gap-4 p-6 lg:overflow-y-auto">
          <Heading>{t('pad.prompts')}</Heading>
          <SegmentedControl
            options={PROMPTS}
            value={s.prompts}
            getLabel={prompt}
            aria-label={t('pad.prompts')}
            onChange={(prompts) => s.set({ prompts })}
            size="small"
            className="w-full"
          />
          <SetupPrompt />
          <Diagram />
          {s.pads.some((other) => other.canRumble) && (
            <SwitchRow
              title={t('pad.rumble')}
              note={t('pad.rumbleNote')}
              isOn={s.rumble}
              onToggle={() => s.set({ rumble: !s.rumble })}
            />
          )}
          <SwitchRow
            title={t('pad.swap')}
            note={t('pad.swapNote')}
            isOn={s.swapConfirm}
            onToggle={() => s.set({ swapConfirm: !s.swapConfirm })}
          />
          <SwitchRow
            title={t('pad.hold')}
            note={t('pad.holdNote')}
            isOn={s.holdToConfirm}
            onToggle={() => s.set({ holdToConfirm: !s.holdToConfirm })}
          />
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-ink">{t('pad.mode')}</span>
            <SegmentedControl
              options={['shared', 'perPlayer'] as const}
              value={mode}
              getLabel={(id) => t(id === 'shared' ? 'pad.mode.shared' : 'pad.mode.perPlayer')}
              aria-label={t('pad.mode')}
              onChange={(next) => s.set({ mode: next })}
              size="small"
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-ink">{t('pad.sensitivity')}</span>
            <SegmentedControl
              options={['low', 'medium', 'high'] as const}
              value={s.sensitivity}
              getLabel={(id: Sensitivity) => t(`pad.sensitivity.${id}`)}
              aria-label={t('pad.sensitivity')}
              onChange={(sensitivity) => s.set({ sensitivity })}
              size="small"
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-3 p-6 lg:overflow-y-auto">
          <Heading>{t('pad.onTurn')}</Heading>
          <ul className="flex flex-col gap-3">
            <BindingRow
              glyphs={<PadGlyph button={s.swapConfirm ? 'b' : 'a'} />}
              title={t('pad.confirm')}
              note={t('pad.confirmNote')}
            />
            <BindingRow
              glyphs={<PadGlyph button={s.swapConfirm ? 'a' : 'b'} />}
              title={t('pad.back')}
              note={t('pad.backNote')}
            />
            <BindingRow
              glyphs={<PadGlyph button={s.bindings.stable} />}
              title={t('pad.stable')}
              note={t('pad.stableNote')}
              action="stable"
            />
            <BindingRow
              glyphs={<PadGlyph button={s.bindings.trade} />}
              title={t('pad.trade')}
              note={t('pad.tradeNote')}
              action="trade"
            />
          </ul>
          <Heading>{t('pad.boardSheets')}</Heading>
          <ul className="flex flex-col gap-3">
            <BindingRow
              glyphs={
                <>
                  <DpadGlyph />
                  <PadGlyph button="ls" />
                </>
              }
              title={t('pad.focus')}
              note={t('pad.focusNote')}
            />
            <BindingRow
              glyphs={<PadGlyph button="rs" />}
              title={t('pad.inspect')}
              note={t('pad.inspectNote')}
            />
            <BindingRow
              glyphs={
                <>
                  <PadGlyph button={tabPrev} />
                  <PadGlyph button={tabNext} />
                </>
              }
              title={t('pad.tabs')}
              note={t('pad.tabsNote')}
              action="tabs"
            />
            <BindingRow
              glyphs={
                <>
                  <PadGlyph button={down} />
                  <PadGlyph button={up} />
                </>
              }
              title={t('pad.amounts')}
              note={t('pad.amountsNote')}
              action="amounts"
            />
          </ul>
          <Heading>{t('pad.anytime')}</Heading>
          <ul className="flex flex-col gap-3">
            <BindingRow
              glyphs={<PadGlyph button={s.bindings.log} />}
              title={t('pad.log')}
              note={t('pad.logNote')}
              action="log"
            />
            <BindingRow
              glyphs={<PadGlyph button="start" />}
              title={t('pad.menu')}
              note={t('pad.menuNote')}
            />
          </ul>
        </div>
      </div>

      <SheetFooter>
        <div className="flex items-center gap-4">
          <Button variant="secondary" size="large" onClick={s.resetSettings}>
            {t('pad.reset')}
          </Button>
          <p className="max-w-md text-sm text-muted">{t('pad.resetNote')}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="large" padAction="back" onClick={close}>
            {t('pad.panelBack')}
          </Button>
          <Button variant="confirm" size="large" padDefault onClick={close}>
            {t('pad.done')}
          </Button>
        </div>
      </SheetFooter>
    </Sheet>
  )
}
