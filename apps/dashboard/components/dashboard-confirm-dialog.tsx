import {useEffect, useRef} from 'react'

/** Standard branded confirmation dialog for Dashboard actions. */
export function DashboardConfirmDialog({
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  destructive = false,
  onConfirm,
  onCancel
}: {
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLElement>(null)
  const onCancelRef = useRef(onCancel)

  useEffect(() => { onCancelRef.current = onCancel }, [onCancel])

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    cancelRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancelRef.current()
      }
      if (event.key === 'Tab') {
        const buttons = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)')
        if (!buttons?.length) return
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus()
    }
  }, [])

  return (
    <div className="dashboard-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onCancel() }}>
      <section
        ref={dialogRef}
        className={`dashboard-confirm-dialog${destructive ? ' is-destructive' : ''}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dashboard-confirm-title"
        aria-describedby="dashboard-confirm-description"
      >
        <div className="dashboard-confirm-icon" aria-hidden="true">{destructive ? '!' : '?'}</div>
        <div className="dashboard-confirm-copy">
          <span className="dashboard-confirm-eyebrow">Konfirmasi tindakan</span>
          <h2 id="dashboard-confirm-title">{title}</h2>
          <p id="dashboard-confirm-description">{description}</p>
        </div>
        <div className="dashboard-confirm-actions">
          <button ref={cancelRef} type="button" className="dashboard-confirm-cancel" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className="dashboard-confirm-submit" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </section>
    </div>
  )
}
