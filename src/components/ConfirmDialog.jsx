import { useEffect } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'

export default function ConfirmDialog({
  isOpen,
  title = 'Confirm Delete',
  message,
  confirmLabel = 'Delete',
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(e) {
      if (e.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, loading, onCancel])

  if (!isOpen) return null

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel()
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-3xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-400/15 text-rose-400">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h3 className="text-lg font-extrabold text-white">{title}</h3>
        <p className="mt-1.5 text-sm text-neutral-400">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-full border border-neutral-700 px-4 py-2 text-xs font-bold text-neutral-300 hover:bg-neutral-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-400 px-5 py-2 text-xs font-extrabold text-neutral-950 hover:bg-rose-300 disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
