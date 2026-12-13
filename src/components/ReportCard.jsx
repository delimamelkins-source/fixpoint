import { useEffect, useState } from 'react'
import { MapPin, Calendar, Tag, Pencil, Trash2, MessageSquare, ArrowRight, Check, Loader2, Maximize2 } from 'lucide-react'
import Lightbox from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'
import { supabase } from '../lib/supabase'

const STATUS_LABELS = {
  reported: 'Reported',
  verified: 'Verified',
  in_progress: 'Fixing',
  resolved: 'Fixed',
  rejected: 'Rejected',
}

const PROGRESS_STEPS = [
  { key: 'reported', label: 'Reported' },
  { key: 'verified', label: 'Verified' },
  { key: 'in_progress', label: 'Fixing' },
  { key: 'resolved', label: 'Fixed' },
]

function getStepIndex(status) {
  const idx = PROGRESS_STEPS.findIndex((s) => s.key === status)
  return idx === -1 ? 0 : idx
}

function getCardTheme(report) {
  if (report.status === 'resolved') return 'bg-lime-300 text-neutral-950'
  if (report.status === 'rejected') return 'bg-neutral-300 text-neutral-950'
  if (report.severity === 'high') return 'bg-rose-400 text-neutral-950'
  if (report.severity === 'medium' || report.status === 'in_progress') {
    return 'bg-amber-300 text-neutral-950'
  }
  return 'bg-lime-200 text-neutral-950'
}

const NEXT_ACTION = {
  reported: { next: 'verified', label: 'Verify' },
  verified: { next: 'in_progress', label: 'Start Fixing' },
  in_progress: { next: 'resolved', label: 'Mark Fixed' },
}

export default function ReportCard({
  report,
  canModify,
  isAdmin,
  onEdit,
  onDelete,
  onQuickStatusChange,
}) {
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [signedPhotoUrl, setSignedPhotoUrl] = useState('')
  const [signedProofUrl, setSignedProofUrl] = useState('')
  const [lightboxIndex, setLightboxIndex] = useState(-1)
  const theme = getCardTheme(report)
  const nextAction = NEXT_ACTION[report.status]

  const lightboxSlides = [
    ...(signedPhotoUrl ? [{ src: signedPhotoUrl, alt: `${report.title} (Reported)` }] : []),
    ...(signedProofUrl ? [{ src: signedProofUrl, alt: `${report.title} (Proof of Fix)` }] : []),
  ]

  // Fetch short-lived signed URLs for Reported Photo & Proof-of-Fix Photo
  useEffect(() => {
    let active = true
    async function loadPhotos() {
      if (!supabase) return
      if (report.photo_path) {
        const { data, error } = await supabase.storage
          .from('issue-photos')
          .createSignedUrl(report.photo_path, 3600)
        if (!error && data?.signedUrl && active) setSignedPhotoUrl(data.signedUrl)
      } else {
        setSignedPhotoUrl('')
      }

      if (report.resolved_photo_path) {
        const { data, error } = await supabase.storage
          .from('issue-photos')
          .createSignedUrl(report.resolved_photo_path, 3600)
        if (!error && data?.signedUrl && active) setSignedProofUrl(data.signedUrl)
      } else {
        setSignedProofUrl('')
      }
    }
    loadPhotos()
    return () => {
      active = false
    }
  }, [report.photo_path, report.resolved_photo_path])

  async function handleStatusChange(nextStatus) {
    if (!onQuickStatusChange || nextStatus === report.status) return
    setUpdatingStatus(true)
    try {
      await onQuickStatusChange(report, nextStatus)
    } finally {
      setUpdatingStatus(false)
    }
  }
  const tags = (report.report_tags || [])
    .map((rt) => rt.tags)
    .filter(Boolean)

  const formattedDate = new Date(report.created_at).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <article
      className={`flex flex-col justify-between rounded-3xl p-5 shadow-lg transition hover:-translate-y-0.5 ${theme}`}
    >
      <div>
        {/* Top Row: Category + Action Buttons */}
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-neutral-950 px-3 py-1 text-[11px] font-bold text-white">
              {report.issue_categories?.name || 'General'}
            </span>
            <span className="rounded-full bg-neutral-950/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide">
              {STATUS_LABELS[report.status] || report.status}
            </span>
          </div>

          {canModify && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onEdit(report)}
                title="Edit report"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950 text-white transition hover:bg-neutral-800 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(report)}
                title="Delete report"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950/85 text-rose-300 transition hover:bg-neutral-950 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Title & Description */}
        <h3 className="text-lg font-extrabold leading-snug tracking-tight">
          {report.title}
        </h3>
        <p className="mt-1.5 line-clamp-3 text-sm font-medium text-neutral-900/80">
          {report.description}
        </p>

        {/* Location & Date */}
        <div className="mt-3 space-y-1 text-xs font-semibold text-neutral-900/80">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {report.puroks?.name} — {report.landmark}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>
              {formattedDate}
              {isAdmin && report.profiles?.full_name
                ? ` · by ${report.profiles.full_name}`
                : ''}
            </span>
          </div>
        </div>

        {/* Private Signed-URL Photos: Reported (Before) & Proof of Fix (After) */}
        {(signedPhotoUrl || signedProofUrl) && (
          <div
            className={`mt-3 grid gap-2 ${
              signedPhotoUrl && signedProofUrl ? 'grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {signedPhotoUrl && (
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="group relative block w-full overflow-hidden rounded-2xl border border-neutral-950/15 cursor-pointer"
                title="Click to inspect full photo"
              >
                <img
                  src={signedPhotoUrl}
                  alt={report.title}
                  loading="lazy"
                  className="h-32 w-full object-cover transition group-hover:scale-[1.03]"
                />
                <span className="keep-dark-pill absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-neutral-950/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                  <Maximize2 className="h-2.5 w-2.5" />
                  Reported
                </span>
              </button>
            )}
            {signedProofUrl && (
              <button
                type="button"
                onClick={() => setLightboxIndex(signedPhotoUrl ? 1 : 0)}
                className="group relative block w-full overflow-hidden rounded-2xl border-2 border-neutral-950/40 cursor-pointer"
                title="Click to inspect proof of fix"
              >
                <img
                  src={signedProofUrl}
                  alt={`Proof of fix for ${report.title}`}
                  loading="lazy"
                  className="h-32 w-full object-cover transition group-hover:scale-[1.03]"
                />
                <span className="keep-dark-pill absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-neutral-950 px-2 py-0.5 text-[10px] font-extrabold text-lime-300">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  Proof of Fix
                </span>
              </button>
            )}
          </div>
        )}

        <Lightbox
          open={lightboxIndex >= 0}
          close={() => setLightboxIndex(-1)}
          index={lightboxIndex >= 0 ? lightboxIndex : 0}
          slides={lightboxSlides}
        />

        {/* M:N Hazard Tags */}
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-1 rounded-full bg-neutral-950/12 px-2.5 py-0.5 text-[11px] font-bold"
              >
                <Tag className="h-2.5 w-2.5" />
                {t.name}
              </span>
            ))}
          </div>
        )}

        {/* Admin Notes */}
        {report.admin_notes && (
          <div className="mt-3 flex items-start gap-1.5 rounded-2xl bg-neutral-950/10 p-2.5 text-xs font-medium">
            <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong className="font-bold">Barangay Note:</strong> {report.admin_notes}
            </span>
          </div>
        )}
      </div>

      {/* 4-Step Visual Progress Tracker */}
      {report.status !== 'rejected' && (
        <div className="mt-4 rounded-2xl bg-neutral-950/10 px-3 py-2.5">
          <div className="grid grid-cols-4 gap-1.5">
            {PROGRESS_STEPS.map((step, i) => {
              const currentIdx = getStepIndex(report.status)
              const reached = i <= currentIdx
              return (
                <div key={step.key} className="flex flex-col gap-1">
                  <div
                    className={`h-1.5 rounded-full transition ${
                      reached ? 'bg-neutral-950' : 'bg-neutral-950/20'
                    }`}
                  />
                  <span
                    className={`text-[10px] font-bold leading-none ${
                      reached ? 'text-neutral-950' : 'text-neutral-950/45'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Admin 1-Click Next-Step Button (when not yet resolved) */}
      {isAdmin && onQuickStatusChange && nextAction && (
        <div className="mt-3">
          <button
            type="button"
            disabled={updatingStatus}
            onClick={() => handleStatusChange(nextAction.next)}
            className="keep-dark-pill inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-neutral-950 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
          >
            {updatingStatus ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : nextAction.next === 'resolved' ? (
              <Check className="h-3.5 w-3.5 text-lime-300" strokeWidth={3} />
            ) : (
              <ArrowRight className="h-3.5 w-3.5 text-amber-300" />
            )}
            {nextAction.label}
          </button>
        </div>
      )}

      {/* Bottom White Pill Bar (ID + Severity on left; dark Status dropdown on right for Admins) */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-neutral-900">
        <div className="flex items-center gap-2">
          <span>#{report.id}</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
              report.severity === 'high'
                ? 'bg-rose-500 text-white'
                : report.severity === 'medium'
                  ? 'bg-amber-400 text-neutral-950'
                  : 'bg-lime-400 text-neutral-950'
            }`}
          >
            {report.severity}
          </span>
        </div>

        {isAdmin && onQuickStatusChange ? (
          <select
            aria-label="Change report status"
            disabled={updatingStatus}
            value={report.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="keep-dark-pill rounded-full bg-neutral-950 px-3 py-1 text-[11px] font-extrabold text-white outline-none cursor-pointer"
          >
            <option value="reported">Reported</option>
            <option value="verified">Verified</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
          </select>
        ) : (
          <span className="text-[11px] font-extrabold uppercase text-neutral-700">
            {STATUS_LABELS[report.status] || report.status}
          </span>
        )}
      </div>
    </article>
  )
}
