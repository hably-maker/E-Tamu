import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

// Sistem feedback ringan (tanpa dependency): toast + dialog konfirmasi.
// Dipanggil dari mana saja lewat showToast() / showConfirm().

const toastListeners = new Set()
let toastSeq = 0

export function showToast(message, type = 'success') {
  const item = { id: ++toastSeq, message, type }
  toastListeners.forEach((fn) => fn(item))
}

const confirmListeners = new Set()
let confirmResolver = null

export function showConfirm({
  title = 'Konfirmasi',
  message = '',
  confirmText = 'Ya',
  cancelText = 'Batal',
  danger = false
} = {}) {
  return new Promise((resolve) => {
    confirmResolver = resolve
    confirmListeners.forEach((fn) => fn({ title, message, confirmText, cancelText, danger }))
  })
}

const TOAST_ICON = { success: 'check_circle', error: 'error', info: 'info' }
const TOAST_COLOR = { success: 'text-secondary', error: 'text-error', info: 'text-secondary' }

export default function FeedbackHost() {
  const [toasts, setToasts] = useState([])
  const [confirm, setConfirm] = useState(null)
  const confirmBtnRef = useRef(null)
  const cancelBtnRef = useRef(null)

  useEffect(() => {
    const onToast = (item) => {
      setToasts((prev) => [...prev, item])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id))
      }, 4000)
    }
    toastListeners.add(onToast)
    return () => toastListeners.delete(onToast)
  }, [])

  useEffect(() => {
    const onConfirm = (cfg) => setConfirm(cfg)
    confirmListeners.add(onConfirm)
    return () => confirmListeners.delete(onConfirm)
  }, [])

  const resolve = (value) => {
    setConfirm(null)
    if (confirmResolver) {
      confirmResolver(value)
      confirmResolver = null
    }
  }

  useEffect(() => {
    if (!confirm) return
    const onKey = (e) => {
      if (e.key === 'Escape') resolve(false)
    }
    document.addEventListener('keydown', onKey)
    const id = setTimeout(() => {
      if (confirm.danger) confirmBtnRef.current?.focus()
      else cancelBtnRef.current?.focus()
    }, 0)
    return () => {
      document.removeEventListener('keydown', onKey)
      clearTimeout(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirm])

  return (
    <>
      <div className="fixed bottom-margin-desktop right-margin-desktop z-[300] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="toast-in glass-float rounded-xl px-4 py-3 flex items-start gap-3 shadow-lg pointer-events-auto"
          >
            <Icon
              name={TOAST_ICON[t.type] || 'info'}
              className={`${TOAST_COLOR[t.type] || 'text-secondary'} text-[20px] shrink-0`}
            />
            <p className="text-sm text-on-surface leading-snug">{t.message}</p>
          </div>
        ))}
      </div>

      {confirm && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={confirm.title}
          onClick={() => resolve(false)}
        >
          <div
            className="glass-float rounded-2xl p-6 w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline-md text-headline-md text-on-surface mb-2">
              {confirm.title}
            </h3>
            <p className="text-body-md text-on-surface-variant mb-6">{confirm.message}</p>
            <div className="flex justify-end gap-3">
              <button
                ref={cancelBtnRef}
                type="button"
                onClick={() => resolve(false)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-on-surface font-label-md hover:bg-surface-container-high transition-all"
              >
                {confirm.cancelText}
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                onClick={() => resolve(true)}
                className={`px-4 py-2 rounded-lg font-label-md text-on-primary transition-all ${
                  confirm.danger ? 'bg-error hover:opacity-90' : 'bg-secondary hover:opacity-90'
                }`}
              >
                {confirm.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
