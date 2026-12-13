import { useEffect, useState } from 'react'
import { X, Loader2, AlertCircle, Check, MapPin, Crosshair, Camera, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import MatiaoMap from './MatiaoMap'
import { compressPhoto } from '../utils/compressPhoto'

const SEVERITIES = ['low', 'medium', 'high']
const STATUSES = ['reported', 'verified', 'in_progress', 'resolved', 'rejected']

export default function ReportModal({
  isOpen,
  onClose,
  onSaved,
  reportToEdit,
  puroks,
  categories,
  tags,
}) {
  const { user, profile, isAdmin } = useAuth()
  const isEditing = Boolean(reportToEdit)

  const [title, setTitle] = useState('')
  const [purokId, setPurokId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [landmark, setLandmark] = useState('')
  const [description, setDescription] = useState('')
  const [severity, setSeverity] = useState('medium')
  const [status, setStatus] = useState('reported')
  const [adminNotes, setAdminNotes] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState([])
  const [latitude, setLatitude] = useState(null)
  const [longitude, setLongitude] = useState(null)
  const [showMapPicker, setShowMapPicker] = useState(false)
  const [locating, setLocating] = useState(false)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [existingPhotoPath, setExistingPhotoPath] = useState(null)
  const [proofFile, setProofFile] = useState(null)
  const [proofPreview, setProofPreview] = useState('')
  const [existingProofPath, setExistingProofPath] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setError('')
    if (reportToEdit) {
      setTitle(reportToEdit.title || '')
      setPurokId(String(reportToEdit.purok_id || ''))
      setCategoryId(String(reportToEdit.category_id || ''))
      setLandmark(reportToEdit.landmark || '')
      setDescription(reportToEdit.description || '')
      setSeverity(reportToEdit.severity || 'medium')
      setStatus(reportToEdit.status || 'reported')
      setAdminNotes(reportToEdit.admin_notes || '')
      const existingTags = (reportToEdit.report_tags || []).map((rt) =>
        rt.tag_id ?? rt.tags?.id
      )
      setSelectedTagIds(existingTags.filter(Boolean))
      setLatitude(reportToEdit.latitude ?? null)
      setLongitude(reportToEdit.longitude ?? null)
      setShowMapPicker(
        reportToEdit.latitude != null && reportToEdit.longitude != null
      )
      setPhotoFile(null)
      setPhotoPreview('')
      setExistingPhotoPath(reportToEdit.photo_path || null)
      setProofFile(null)
      setProofPreview('')
      setExistingProofPath(reportToEdit.resolved_photo_path || null)
    } else {
      setTitle('')
      setPurokId(
        profile?.purok_id
          ? String(profile.purok_id)
          : puroks[0]
            ? String(puroks[0].id)
            : ''
      )
      setCategoryId(categories[0] ? String(categories[0].id) : '')
      setLandmark(profile?.street_address || '')
      setDescription('')
      setSeverity('medium')
      setStatus('reported')
      setAdminNotes('')
      setSelectedTagIds([])
      setLatitude(null)
      setLongitude(null)
      setShowMapPicker(false)
      setPhotoFile(null)
      setPhotoPreview('')
      setExistingPhotoPath(null)
      setProofFile(null)
      setProofPreview('')
      setExistingProofPath(null)
    }
  }, [isOpen, reportToEdit, puroks, categories, profile])

  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(e) {
      if (e.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, saving, onClose])

  if (!isOpen) return null

  function toggleTag(id) {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.')
      return
    }
    if (landmark.trim().length < 2) {
      setError('Landmark must be at least 2 characters.')
      return
    }
    if (description.trim().length < 5) {
      setError('Description must be at least 5 characters.')
      return
    }
    if (!purokId || !categoryId) {
      setError('Please select both a Purok and an Issue Category.')
      return
    }
    if (isAdmin && isEditing && status === 'resolved' && !proofFile && !existingProofPath) {
      setError('Please upload a Proof of Fix photo before marking this report as Resolved.')
      return
    }

    setSaving(true)
    try {
      let reportId = reportToEdit?.id
      let finalPhotoPath = existingPhotoPath
      let finalProofPath = existingProofPath

      if (photoFile) {
        const optimizedFile = await compressPhoto(photoFile)
        const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase()
        const storagePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
        const { error: uploadErr } = await supabase.storage
          .from('issue-photos')
          .upload(storagePath, optimizedFile, {
            cacheControl: '3600',
            upsert: false,
          })
        if (uploadErr) throw uploadErr
        finalPhotoPath = storagePath
      }

      if (isAdmin && isEditing && proofFile && reportId) {
        const optimizedProof = await compressPhoto(proofFile)
        const ext = (proofFile.name.split('.').pop() || 'jpg').toLowerCase()
        const proofPath = `resolved/${reportId}/${Date.now()}.${ext}`
        const { error: proofErr } = await supabase.storage
          .from('issue-photos')
          .upload(proofPath, optimizedProof, {
            cacheControl: '3600',
            upsert: false,
          })
        if (proofErr) throw proofErr
        finalProofPath = proofPath
      }

      const payload = {
        title: title.trim(),
        purok_id: Number(purokId),
        category_id: Number(categoryId),
        landmark: landmark.trim(),
        description: description.trim(),
        severity,
        latitude,
        longitude,
        photo_path: finalPhotoPath,
      }

      if (isAdmin && isEditing) {
        payload.status = status
        payload.admin_notes = adminNotes.trim() || null
        payload.resolved_photo_path = finalProofPath
      }

      if (isEditing) {
        const { error: updateErr } = await supabase
          .from('issue_reports')
          .update(payload)
          .eq('id', reportId)
        if (updateErr) throw updateErr

        // Sync M:N report_tags: delete removed, insert new
        const { error: delTagsErr } = await supabase
          .from('report_tags')
          .delete()
          .eq('report_id', reportId)
        if (delTagsErr) throw delTagsErr
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('issue_reports')
          .insert({
            ...payload,
            user_id: user.id,
            status: 'reported',
          })
          .select('id')
          .single()
        if (insertErr) throw insertErr
        reportId = inserted.id
      }

      if (selectedTagIds.length > 0 && reportId) {
        const tagRows = selectedTagIds.map((tagId) => ({
          report_id: reportId,
          tag_id: tagId,
        }))
        const { error: tagErr } = await supabase.from('report_tags').insert(tagRows)
        if (tagErr) throw tagErr
      }

      toast.success(
        isEditing ? `Report #${reportId} updated!` : 'Street issue report submitted!'
      )
      onSaved()
      onClose()
    } catch (err) {
      setError(err.message || 'Could not save report.')
    } finally {
      setSaving(false)
    }
  }

  function handlePhotoChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      toast.error('Only JPG, PNG, or WebP images are allowed.')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      toast.error('Photo must be 15 MB or smaller (auto-compressed on upload).')
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  function handleUseMyGps() {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)))
        setLongitude(Number(pos.coords.longitude.toFixed(6)))
        setShowMapPicker(true)
        setLocating(false)
        toast.success('GPS location pinned!')
      },
      () => {
        setLocating(false)
        toast.error('Could not get GPS location. Click directly on the map instead.')
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-neutral-900 border border-neutral-800 p-6 shadow-2xl">
        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              {isEditing ? `Edit Report #${reportToEdit.id}` : 'Report Street Issue'}
            </h2>
            <p className="text-xs text-neutral-400">
              {isEditing
                ? 'Update issue details or hazard tags.'
                : 'Report a busted streetlight, clogged drain, or road hazard.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white cursor-pointer"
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-neutral-300">
              Issue Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Busted Streetlight near Bakery"
              className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-neutral-300">
                Purok / Zone *
              </label>
              <select
                required
                value={purokId}
                onChange={(e) => setPurokId(e.target.value)}
                className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300"
              >
                <option value="">Select Purok</option>
                {puroks.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-neutral-300">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-neutral-300">
              Exact Landmark / Street *
            </label>
            <input
              type="text"
              required
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g., Near Matiao Covered Court / Matiao Mini Market"
              className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-neutral-300">
              Description *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the hazard, how long it has been broken, etc."
              className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
          </div>

          {/* Severity Pill Picker */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-neutral-300">
              Severity Level *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SEVERITIES.map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverity(sev)}
                  className={`rounded-full py-2 text-xs font-extrabold uppercase transition cursor-pointer ${
                    severity === sev
                      ? sev === 'high'
                        ? 'bg-rose-400 text-neutral-950'
                        : sev === 'medium'
                          ? 'bg-amber-300 text-neutral-950'
                          : 'bg-lime-300 text-neutral-950'
                      : 'border border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-white'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Private Photo Evidence Upload */}
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-300">
                <Camera className="h-3.5 w-3.5 text-amber-300" />
                <span>Photo Evidence (optional, max 5 MB)</span>
              </div>
              {(photoFile || existingPhotoPath) && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null)
                    setPhotoPreview('')
                    setExistingPhotoPath(null)
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-300 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              )}
            </div>

            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Selected preview"
                className="mt-2.5 h-36 w-full rounded-xl object-cover border border-neutral-800"
              />
            ) : existingPhotoPath ? (
              <p className="mt-2 text-[11px] font-semibold text-lime-300">
                Private photo attached. Choose a new file below to replace it.
              </p>
            ) : null}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="mt-2.5 block w-full text-xs text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-neutral-800 file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-amber-300 hover:file:bg-neutral-700 cursor-pointer"
            />
          </div>

          {/* Optional OpenStreetMap Pin Picker */}
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-300">
                <MapPin className="h-3.5 w-3.5 text-amber-300" />
                <span>Pin on Barangay Matiao Map (optional)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUseMyGps}
                  disabled={locating}
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-[11px] font-bold text-neutral-200 hover:border-amber-300 hover:text-amber-300 cursor-pointer"
                >
                  {locating ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Crosshair className="h-3 w-3" />
                  )}
                  My GPS
                </button>
                <button
                  type="button"
                  onClick={() => setShowMapPicker((v) => !v)}
                  className="rounded-full bg-neutral-800 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-neutral-700 cursor-pointer"
                >
                  {showMapPicker ? 'Hide Map' : 'Open Map'}
                </button>
              </div>
            </div>

            {latitude != null && longitude != null && (
              <div className="mt-2 flex items-center justify-between text-[11px] text-lime-300">
                <span>
                  Pinned: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLatitude(null)
                    setLongitude(null)
                  }}
                  className="font-bold text-rose-300 hover:underline cursor-pointer"
                >
                  Clear pin
                </button>
              </div>
            )}

            {showMapPicker && (
              <div className="mt-3 space-y-1.5">
                <p className="text-[11px] text-neutral-400">
                  Click anywhere on the Barangay Matiao map to drop or move your pin.
                </p>
                <MatiaoMap
                  mode="picker"
                  latitude={latitude}
                  longitude={longitude}
                  onPick={(lat, lng) => {
                    setLatitude(lat)
                    setLongitude(lng)
                  }}
                  heightClass="h-52"
                />
              </div>
            )}
          </div>

          {/* M:N Hazard Tags Checkboxes */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-neutral-300">
              Hazard Tags (select all that apply)
            </label>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => {
                const active = selectedTagIds.includes(tag.id)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-amber-300 text-neutral-950'
                        : 'border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-600'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" strokeWidth={3} />}
                    {tag.name}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Admin-only Status & Notes */}
          {isAdmin && isEditing && (
            <div className="space-y-3 rounded-2xl border border-lime-300/30 bg-lime-300/5 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-lime-300">
                Barangay Admin Controls
              </p>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-300">
                  Repair Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-lime-300"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.replace('_', ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-300">
                  Barangay Action / Repair Notes
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="e.g., Electrician scheduled for Friday morning"
                  className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2 text-sm text-white placeholder-neutral-500 outline-none focus:border-lime-300"
                />
              </div>
              {status === 'resolved' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-lime-300">
                    Proof of Fix Photo * (Required for Resolved)
                  </label>
                  {proofPreview ? (
                    <img
                      src={proofPreview}
                      alt="Proof preview"
                      className="mb-2 h-28 w-full rounded-xl object-cover border border-neutral-800"
                    />
                  ) : existingProofPath ? (
                    <p className="mb-1.5 text-[11px] font-semibold text-lime-300">
                      Proof of Fix photo already attached (choose a file to replace).
                    </p>
                  ) : null}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
                        toast.error('Only JPG, PNG, or WebP images are allowed.')
                        return
                      }
                      setProofFile(f)
                      setProofPreview(URL.createObjectURL(f))
                    }}
                    className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-lime-300 file:px-3.5 file:py-1.5 file:text-xs file:font-extrabold file:text-neutral-950 cursor-pointer"
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-neutral-700 px-5 py-2.5 text-xs font-bold text-neutral-300 hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-6 py-2.5 text-xs font-extrabold text-neutral-950 transition hover:bg-amber-200 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
