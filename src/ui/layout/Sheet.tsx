import { AnimatePresence, motion } from 'motion/react'
import { createContext, useContext, useEffect, useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { twMerge } from 'tailwind-merge'

const TitleId = createContext<string | undefined>(undefined)

/** A modal over the table, rendered into <body> so no panel's blur or overflow can clip it. With
 * `onDismiss`, Escape and clicking outside close it; without, the game is waiting on an answer. */
export function Sheet({
  open = true,
  onDismiss,
  className = '',
  children,
}: {
  open?: boolean
  onDismiss?: () => void
  className?: string
  children: ReactNode
}) {
  const titleId = useId()

  useEffect(() => {
    if (!open || !onDismiss) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onDismiss])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            aria-hidden
            className="absolute inset-0 bg-page/70 backdrop-blur-sm"
            onClick={onDismiss}
          />
          <motion.dialog
            open
            aria-modal
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className={twMerge(
              'relative m-0 flex max-h-full w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-panel p-0 text-ink shadow-2xl shadow-black/60',
              className,
            )}
          >
            <TitleId.Provider value={titleId}>{children}</TitleId.Provider>
          </motion.dialog>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** The sheet's title; it names the dialog for assistive tech. */
export function SheetTitle({ children }: { children: ReactNode }) {
  const id = useContext(TitleId)
  return (
    <h2 id={id} className="type-heading text-ink">
      {children}
    </h2>
  )
}

export function SheetHeader({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <header
      className={twMerge(
        'flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-6',
        className,
      )}
    >
      {children}
    </header>
  )
}

/** Hint on the left, actions on the right. */
export function SheetFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-6">
      {children}
    </footer>
  )
}
