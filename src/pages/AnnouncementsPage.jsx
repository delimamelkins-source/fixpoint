import { useEffect, useState } from 'react'
import {
  Megaphone,
  Pin,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  Calendar,
  Wrench,
  AlertTriangle,
  Info,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'

const CATEGORY_META = {
  advisory: { label: 'Advisory', icon: Info, badge: 'bg-amber-300 text-neutral-950' },
  maintenance: { label: 'Maintenance', icon: Wrench, badge: 'bg-teal-300 text-neutral-950' },
  event: { label: 'Community Event', icon: Calendar, badge: 'bg-lime-300 text-neutral-950' },
  emergency: { label: 'Emergency', icon: AlertTriangle, badge: 'bg-rose-400 text-neutral-950' },
}

export default function AnnouncementsPage() {
  const { user, isAdmin } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [catFilter, setCatFilter] = useState('')

  // Admin create form state
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState('advisory')
  const [isPinned, setIsPinned] = useState(false)
  const [saving, setSaving] = useState(false)

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  async function loadAnnouncements() {
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('announcements')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })

      if (catFilter) query = query.eq('category', catFilter)

      const { data, error: err } = await query
      if (err) throw err
      setItems(data || [])
    } catch (err) {
      setError(err.message || 'Could not load barangay announcements.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnnouncements()
  }, [catFilter])

  async function handleCreate(e) {
    e.preventDefault()
    if (title.trim().length < 3 || content.trim().length < 5) {
      toast.error('Please enter a valid title and announcement message.')
      return
    }
    setSaving(true)
    try {
      const { error: err } = await supabase.from('announcements').insert({
        author_id: user.id,
        title: title.trim(),
        content: content.trim(),
        category,
        is_pinned: isPinned,
      })
      if (err) throw err
      setTitle('')
      setContent('')
      setCategory('advisory')
      setIsPinned(false)
      setShowForm(false)
      toast.success('Announcement published to Barangay Matiao!')
      await loadAnnouncements()
    } catch (err) {
      toast.error(err.message || 'Could not publish announcement.')
    } finally {
      setSaving(false)
    }
  }

  async function handleTogglePin(item) {
    const { error: err } = await supabase
      .from('announcements')
      .update({ is_pinned: !item.is_pinned })
      .eq('id', item.id)
    if (err) {
      toast.error(err.message)
      return
    }
    toast.success(item.is_pinned ? 'Announcement unpinned.' : 'Announcement pinned to top!')
    await loadAnnouncements()
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const { error: err } = await supabase
        .from('announcements')
        .delete()
        .eq('id', deleteTarget.id)
      if (err) throw err
      setDeleteTarget(null)
      toast.success('Announcement deleted.')
      await loadAnnouncements()
    } catch (err) {
      toast.error(err.message || 'Could not delete announcement.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-300 text-neutral-950">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Barangay Matiao News &amp; Advisories
            </h1>
            <p className="text-xs text-neutral-400">
              Official maintenance schedules, clean-up drives, and emergency notices.
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 self-start rounded-full bg-amber-300 px-5 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-200 sm:self-auto cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            {showForm ? 'Close Form' : 'Post Announcement'}
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: '', label: 'All Updates' },
          { key: 'advisory', label: 'Advisory' },
          { key: 'maintenance', label: 'Maintenance' },
          { key: 'event', label: 'Community Event' },
          { key: 'emergency', label: 'Emergency' },
        ].map((f) => (
          <button
            key={f.key || 'all'}
            type="button"
            onClick={() => setCatFilter(f.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
              catFilter === f.key
                ? 'bg-amber-300 text-neutral-950'
                : 'border border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-amber-300/60'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Admin Create Form */}
      {isAdmin && showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-3xl border border-neutral-800 bg-neutral-900 p-5"
        >
          <h2 className="text-sm font-extrabold text-white">
            Publish New Barangay Announcement
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-neutral-300">
                Headline *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Streetlight Repair Schedule in Purok Mabungahon"
                className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-neutral-300">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300"
              >
                <option value="advisory">Advisory</option>
                <option value="maintenance">Maintenance</option>
                <option value="event">Community Event</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-neutral-300">
              Announcement Details *
            </label>
            <textarea
              required
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write clear dates, affected puroks, and instructions for residents..."
              className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="h-4 w-4 accent-amber-300"
              />
              Pin this announcement to the top
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-6 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-200 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Publish Now
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-4 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Announcements List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-3xl border border-neutral-800 bg-neutral-900 p-5"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-neutral-800 bg-neutral-900/40 p-12 text-center text-sm text-neutral-400">
          No announcements posted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const meta = CATEGORY_META[item.category] || CATEGORY_META.advisory
            const Icon = meta.icon
            return (
              <article
                key={item.id}
                className="rounded-3xl border border-neutral-800 bg-neutral-900 p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold ${meta.badge}`}
                    >
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                    {item.is_pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-300">
                        <Pin className="h-2.5 w-2.5" />
                        Pinned
                      </span>
                    )}
                    <span className="text-[11px] text-neutral-400">
                      {new Date(item.created_at).toLocaleDateString('en-PH', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(item)}
                        title={item.is_pinned ? 'Unpin' : 'Pin to top'}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-amber-300 hover:text-amber-300 cursor-pointer"
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="Delete announcement"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-rose-400 hover:border-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="mt-3 text-lg font-extrabold text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-neutral-300">
                  {item.content}
                </p>
              </article>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Announcement?"
        message={`Remove "${deleteTarget?.title}" from Barangay Matiao News?`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
