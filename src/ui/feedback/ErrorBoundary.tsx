import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { Button } from '@/ui/inputs/Button'

function Recovery({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="type-heading text-ink">{t('error.title')}</h1>
      <p className="max-w-md text-muted">{t('error.note')}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="large" onClick={onRetry}>
          {t('error.retry')}
        </Button>
        <Button
          variant="secondary"
          size="large"
          onClick={() => {
            useGame.getState().reset()
            window.location.assign(import.meta.env.BASE_URL)
          }}
        >
          {t('error.newGame')}
        </Button>
      </div>
    </div>
  )
}

/** A render error shows a way out instead of a blank page, including when a save can't be shown. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <Recovery onRetry={() => window.location.reload()} />
  }
}
