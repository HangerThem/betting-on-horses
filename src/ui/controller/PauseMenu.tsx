import { useNavigate } from 'react-router'
import { useI18n } from '@/i18n/useI18n'
import { useControllers } from '@/store/controllers'
import { Button } from '@/ui/inputs/Button'
import { Sheet, SheetHeader, SheetTitle } from '@/ui/layout/Sheet'

const close = () => useControllers.getState().set({ menuOpen: false })

/** The header's Menu, and Start on a controller. Bots wait while it's open. */
export function PauseMenu() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const open = useControllers((s) => s.menuOpen)
  const available = useControllers((s) => s.available)
  const set = useControllers((s) => s.set)

  return (
    <Sheet open={open} onDismiss={close} anyone className="max-w-sm">
      <SheetHeader>
        <SheetTitle>{t('layout.menu')}</SheetTitle>
      </SheetHeader>
      <div className="flex flex-col gap-2 p-6">
        <Button size="large" cover="full" padDefault onClick={close}>
          {t('pad.resume')}
        </Button>
        {available && (
          <Button
            variant="secondary"
            size="large"
            cover="full"
            onClick={() => set({ menuOpen: false, settingsOpen: true })}
          >
            {t('pad.controllerSettings')}
          </Button>
        )}
        <Button
          variant="secondary"
          size="large"
          cover="full"
          onClick={() => set({ menuOpen: false, styleOpen: true })}
        >
          {t('pad.tableStyle')}
        </Button>
        <Button
          variant="secondary"
          size="large"
          cover="full"
          onClick={() => {
            close()
            navigate('/')
          }}
        >
          {t('pad.quit')}
        </Button>
      </div>
    </Sheet>
  )
}
