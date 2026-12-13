import { useEffect, useState } from 'react'
import { X, Camera, CheckCircle2, Loader2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { compressPhoto } from '../utils/compressPhoto'

export default function ResolveReportModal({ report, onClose, onResolved }) {
  const [photoFile, setPhotoFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!report) return
    setPhotoFile(null)
    setPreviewUrl('')
    setAdminNotes(report.admin_notes || '')
    setError('')
  }, [report])

  useEffect(() => {
    if (!report) return
    function onKeyDown(e) {
      if (e.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [report, saving, onClose])

  if (!report) return null

  function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      setError('Only JPG, PNG, or WebP images are allowed.')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Proof photo must be 15 MB or smaller (auto-compressed on upload).')
      return
    }
    setError('')
    setPhotoFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  async function handleConfirmFix(e) {
    e.preventDefault()
    setError('')

    if (!photoFile && !report.resolved_photo_path) {
      setError('Please upload a Proof of Fix photo before marking this report as Fixed.')
      return
    }

    setSaving(true)
    try {
      let resolvedPath = report.resolved_photo_path || null

      if (photoFile) {
        const optimizedFile = await compressPhoto(photoFile)
        const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase()
        const storagePath = `resolved/${report.id}/${Date.now()}.${ext}`
        const { error: uploadErr } = await supabase.storage
          .from('issue-photos')
          .upload(storagePath, optimizedFile, {
            cacheControl: '3600',
            upsert: false,
          })
        if (uploadErr) throw uploadErr
        resolvedPath = storagePath
      }

      const { error: updErr } = await supabase
        .from('issue_reports')
        .update({
          status: 'resolved',
          resolved_photo_path: resolvedPath,
          admin_notes: adminNotes.trim() || null,
        })
        .eq('id', report.id)

      if (updErr) throw updErr

      toast.success(`Report #${report.id} marked Fixed with proof photo — resident notified!`)
      onResolved()
      onClose()
    } catch (err) {
      setError(err.message || 'Could not upload proof of fix.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lime-300 text-neutral-950">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                Verify &amp; Mark Fixed
              </h2>
              <p className="text-xs text-neutral-400">
                Report #{report.id}: {report.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-3 text-xs font-medium text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleConfirmFix} className="space-y-4">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
            <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-300">
              <Camera className="h-4 w-4 text-lime-300" />
              Proof of Fix Photo * (Required)
            </label>
            <p className="mt-1 text-[11px] text-neutral-400">
              Attach a photo showing the repaired streetlight, cleared canal, or fixed road.
            </p>

            {previewUrl && (
              <img
                src={previewUrl}
                alt="Proof of fix preview"
                className="mt-3 h-40 w-full rounded-xl object-cover border border-neutral-800"
              />
            )}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="mt-3 block w-full text-xs text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-lime-300 file:px-4 file:py-1.5 file:text-xs file:font-extrabold file:text-neutral-950 hover:file:bg-lime-200 cursor-pointer"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-neutral-300">
              Repair Completion Note (optional)
            </label>
            <textarea
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="e.g., Replaced busted 50W LED lamp and tested power."
              className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-lime-300"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-full border border-neutral-700 px-4 py-2 text-xs font-bold text-neutral-300 hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-lime-300 px-5 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-lime-200 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Fixed with Proof
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
