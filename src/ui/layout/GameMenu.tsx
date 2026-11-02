import { useNavigate } from 'react-router'
import { useI18n } from '@/i18n/useI18n'
import { useMenu } from '@/store/menu'
import { Button } from '@/ui/inputs/Button'
import { Sheet, SheetHeader, SheetTitle } from './Sheet'

/** The header's Menu. Bots wait while it's open. */
export function GameMenu({ onOpenStyle }: { onOpenStyle: () => void }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const open = useMenu((s) => s.open)
  const setOpen = useMenu((s) => s.setOpen)
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onDismiss={close} className="max-w-sm">
      <SheetHeader>
        <SheetTitle>{t('layout.menu')}</SheetTitle>
      </SheetHeader>
      <div className="flex flex-col gap-2 p-6">
        <Button size="large" cover="full" data-focus-default onClick={close}>
          {t('menu.resume')}
        </Button>
        <Button
          variant="secondary"
          size="large"
          cover="full"
          onClick={() => {
            close()
            onOpenStyle()
          }}
        >
          {t('menu.tableStyle')}
        </Button>
        <Button
          variant="secondary"
          size="large"
          cover="full"
          onClick={() => {
            close()
            navigate('/how-to-play')
          }}
        >
          {t('menu.howToPlay')}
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
          {t('menu.quit')}
        </Button>
      </div>
    </Sheet>
  )
}
