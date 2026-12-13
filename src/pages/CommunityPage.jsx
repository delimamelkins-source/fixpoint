import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Globe,
  Search,
  MapPin,
  Calendar,
  Tag,
  LayoutGrid,
  Map as MapIcon,
  Megaphone,
  LogIn,
  Sun,
  Moon,
  AlertCircle,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import MatiaoMap from '../components/MatiaoMap'

const STATUS_LABELS = {
  reported: 'Reported',
  verified: 'Verified',
  in_progress: 'Fixing',
  resolved: 'Fixed',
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

function getCardColor(r) {
  if (r.status === 'resolved') return 'bg-lime-300 text-neutral-950'
  if (r.severity === 'high') return 'bg-rose-400 text-neutral-950'
  if (r.severity === 'medium' || r.status === 'in_progress') return 'bg-amber-300 text-neutral-950'
  return 'bg-lime-200 text-neutral-950'
}

export default function CommunityPage({ standalone = false }) {
  const { user } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const [reports, setReports] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [viewMode, setViewMode] = useState('cards')

  useEffect(() => {
    let active = true
    async function loadPublicData() {
      setLoading(true)
      setError('')
      try {
        const [repRes, annRes] = await Promise.all([
          supabase.rpc('get_public_reports'),
          supabase
            .from('announcements')
            .select('*')
            .order('is_pinned', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(3),
        ])
        if (repRes.error) throw repRes.error
        if (active) {
          setReports(repRes.data || [])
          setAnnouncements(annRes.data || [])
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load public community reports.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadPublicData()
    return () => {
      active = false
    }
  }, [])

  const filtered = reports.filter((r) => {
    const q = search.trim().toLowerCase()
    const matchText =
      !q ||
      r.title?.toLowerCase().includes(q) ||
      r.landmark?.toLowerCase().includes(q) ||
      r.purok_name?.toLowerCase().includes(q) ||
      r.category_name?.toLowerCase().includes(q)
    const matchStatus = !statusFilter || r.status === statusFilter
    return matchText && matchStatus
  })

  // Adapt public rows for MatiaoMap popups
  const mapReports = filtered.map((r) => ({
    ...r,
    puroks: { name: r.purok_name },
    issue_categories: { name: r.category_name },
  }))

  const fixedCount = reports.filter((r) => r.status === 'resolved').length
  const fixingCount = reports.filter((r) => r.status === 'in_progress').length

  const body = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-300 text-neutral-950">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Public Barangay Matiao Reports
            </h1>
            <p className="text-xs text-neutral-400">
              Open transparency board — anyone can view reported street hazards and repair status (resident privacy protected).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-neutral-800 bg-neutral-900 p-1">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-amber-300 text-neutral-950'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-amber-300 text-neutral-950'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {/* Quick Public Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
          <p className="text-2xl font-extrabold text-amber-300">{reports.length}</p>
          <p className="text-[11px] font-bold uppercase text-neutral-400">Public Reports</p>
        </div>
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
          <p className="text-2xl font-extrabold text-teal-300">{fixingCount}</p>
          <p className="text-[11px] font-bold uppercase text-neutral-400">Currently Fixing</p>
        </div>
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
          <p className="text-2xl font-extrabold text-lime-300">{fixedCount}</p>
          <p className="text-[11px] font-bold uppercase text-neutral-400">Fixed</p>
        </div>
      </div>

      {/* Latest Barangay News Banner (especially helpful for public visitors) */}
      {announcements.length > 0 && (
        <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-amber-300" />
              <h2 className="text-sm font-extrabold text-white">
                Latest Barangay Matiao Advisories
              </h2>
            </div>
            {user && (
              <Link to="/news" className="text-xs font-bold text-amber-300 hover:underline">
                View all news
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl border border-neutral-800 bg-neutral-950 p-3.5"
              >
                <p className="text-xs font-extrabold text-white line-clamp-1">{a.title}</p>
                <p className="mt-1 text-[11px] text-neutral-400 line-clamp-2">{a.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search public reports by purok, landmark, or issue..."
            className="w-full rounded-2xl border border-neutral-800 bg-neutral-900 py-2.5 pl-11 pr-4 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-2xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-xs font-bold text-neutral-200 outline-none focus:border-amber-300"
        >
          <option value="">All Statuses</option>
          <option value="reported">Reported</option>
          <option value="verified">Verified</option>
          <option value="in_progress">Fixing</option>
          <option value="resolved">Fixed</option>
        </select>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-4 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-52 animate-pulse rounded-3xl border border-neutral-800 bg-neutral-900 p-5"
            />
          ))}
        </div>
      ) : viewMode === 'map' ? (
        <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-4">
          <MatiaoMap mode="view" reports={mapReports} heightClass="h-[460px]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-neutral-800 bg-neutral-900/40 p-12 text-center text-sm text-neutral-400">
          No public reports match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <article
              key={r.id}
              className={`flex flex-col justify-between rounded-3xl p-5 shadow-lg ${getCardColor(r)}`}
            >
              <div>
                <div className="mb-3 flex items-center gap-1.5">
                  <span className="keep-dark-pill rounded-full bg-neutral-950 px-3 py-1 text-[11px] font-bold text-white">
                    {r.category_name}
                  </span>
                  <span className="rounded-full bg-neutral-950/15 px-2.5 py-1 text-[11px] font-bold uppercase">
                    {STATUS_LABELS[r.status] || r.status}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold leading-snug">{r.title}</h3>
                <p className="mt-1.5 line-clamp-3 text-sm font-medium text-neutral-900/80">
                  {r.description}
                </p>

                <div className="mt-3 space-y-1 text-xs font-semibold text-neutral-900/80">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {r.purok_name} — {r.landmark}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {new Date(r.created_at).toLocaleDateString('en-PH', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                {r.tags?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-neutral-950/12 px-2.5 py-0.5 text-[11px] font-bold"
                      >
                        <Tag className="h-2.5 w-2.5" />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {r.admin_notes && (
                  <div className="mt-3 rounded-2xl bg-neutral-950/10 p-2.5 text-xs font-medium">
                    <strong className="font-bold">Barangay Note:</strong> {r.admin_notes}
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-2xl bg-neutral-950/10 px-3 py-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {PROGRESS_STEPS.map((step, i) => {
                    const reached = i <= getStepIndex(r.status)
                    return (
                      <div key={step.key} className="flex flex-col gap-1">
                        <div
                          className={`h-1.5 rounded-full ${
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

              <div className="mt-3 flex items-center justify-between rounded-full bg-white/90 px-3.5 py-2 text-xs font-bold text-neutral-900">
                <span>#{r.id}</span>
                <span className="uppercase">{r.severity}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )

  if (!standalone) return body

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 pb-16">
      <header className="sticky top-0 z-30 border-b border-neutral-800/80 bg-neutral-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm">
              <img src="/fixpoint-logo.png" alt="Flare Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <span className="block text-sm font-extrabold text-white leading-tight">Flare</span>
              <span className="block text-[11px] text-neutral-400">Brgy. Matiao Public Board</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-amber-300 cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-4 py-2 text-xs font-extrabold text-neutral-950 hover:bg-amber-200"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In / Report
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">{body}</main>
    </div>
  )
}
