import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  RotateCcw,
  Plus,
  Loader2,
  AlertCircle,
  LayoutGrid,
  Map as MapIcon,
  Download,
  Printer,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import ReportCard from '../components/ReportCard'
import MatiaoMap from '../components/MatiaoMap'
import { exportReportsToCsv } from '../utils/exportCsv'

export default function ReportsPage({
  refreshKey,
  puroks,
  categories,
  onOpenCreate,
  onEditReport,
  onDeleteReport,
  onQuickStatusChange,
}) {
  const { user, isAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState('cards') // 'cards' | 'map'

  // Search & Filter Controls (Supabase-backed, initialized from URL query params)
  const [search, setSearch] = useState('')
  const [purokFilter, setPurokFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [severityFilter, setSeverityFilter] = useState(
    () => searchParams.get('severity') || ''
  )
  const [statusFilter, setStatusFilter] = useState(
    () => searchParams.get('status') || ''
  )

  useEffect(() => {
    const st = searchParams.get('status')
    const sev = searchParams.get('severity')
    if (st !== null) setStatusFilter(st)
    if (sev !== null) setSeverityFilter(sev)
  }, [searchParams])

  const hasFilters = Boolean(
    search.trim() || purokFilter || categoryFilter || severityFilter || statusFilter
  )

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        let query = supabase
          .from('issue_reports')
          .select(
            `
            *,
            puroks(id, name),
            issue_categories(id, name),
            profiles(full_name),
            report_tags(tag_id, tags(id, name))
          `
          )
          .order('created_at', { ascending: false })

        const q = search.trim()
        if (q) {
          query = query.or(
            `title.ilike.%${q}%,landmark.ilike.%${q}%,description.ilike.%${q}%`
          )
        }
        if (purokFilter) query = query.eq('purok_id', Number(purokFilter))
        if (categoryFilter) query = query.eq('category_id', Number(categoryFilter))
        if (severityFilter) query = query.eq('severity', severityFilter)
        if (statusFilter) query = query.eq('status', statusFilter)

        const { data, error: fetchErr } = await query
        if (fetchErr) throw fetchErr
        if (active) setReports(data || [])
      } catch (err) {
        if (active) setError(err.message || 'Failed to fetch reports.')
      } finally {
        if (active) setLoading(false)
      }
    }, 200)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [search, purokFilter, categoryFilter, severityFilter, statusFilter, refreshKey])

  function resetFilters() {
    setSearch('')
    setPurokFilter('')
    setCategoryFilter('')
    setSeverityFilter('')
    setStatusFilter('')
    setSearchParams({})
  }

  function handleExportCsv() {
    if (reports.length === 0) {
      toast.error('No reports to export.')
      return
    }
    exportReportsToCsv(reports)
    toast.success(`Exported ${reports.length} report(s) to CSV!`)
  }

  const pinnedCount = reports.filter(
    (r) => typeof r.latitude === 'number' && typeof r.longitude === 'number'
  ).length

  return (
    <div className="space-y-6">
      {/* Row 1: Page Header + Primary Report CTA */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {isAdmin ? 'All Barangay Matiao Reports' : 'My Issue Reports'}
          </h1>
          <p className="mt-0.5 text-sm text-neutral-400">
            Search by keyword, filter by purok/category, or switch to Map View.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreate}
          className="hidden md:inline-flex items-center gap-2 rounded-full bg-amber-300 px-5 py-2.5 text-xs font-extrabold text-neutral-950 shadow-lg shadow-amber-300/15 transition hover:bg-amber-200 active:scale-95 cursor-pointer"
        >
          <Plus className="h-4 w-4" strokeWidth={2.75} />
          Report Street Issue
        </button>
      </div>

      {/* Row 2: View Switcher (Left) + Admin Export Actions (Right) */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="grid w-full grid-cols-2 rounded-full border border-neutral-800 bg-neutral-900 p-1 sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 sm:py-1.5 text-xs font-bold transition cursor-pointer ${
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
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 sm:py-1.5 text-xs font-bold transition cursor-pointer ${
              viewMode === 'map'
                ? 'bg-amber-300 text-neutral-950'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            Map
          </button>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-900 px-4 py-2 text-xs font-bold text-neutral-200 transition hover:border-lime-300 hover:text-lime-300 cursor-pointer"
              title="Download filtered reports as CSV for Excel"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-900 px-4 py-2 text-xs font-bold text-neutral-200 transition hover:border-amber-300 hover:text-amber-300 cursor-pointer"
              title="Print summary sheet"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Summary
            </button>
          </div>
        )}
      </div>

      {/* Search & Filter Panel */}
      <div className="space-y-3 sm:rounded-3xl sm:border sm:border-neutral-800 sm:bg-neutral-900 sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, landmark, or street..."
            className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 py-3 pl-11 pr-4 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <select
            value={purokFilter}
            onChange={(e) => setPurokFilter(e.target.value)}
            className="rounded-2xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-xs font-semibold text-neutral-200 outline-none focus:border-amber-300"
          >
            <option value="">All Puroks</option>
            {puroks.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-2xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-xs font-semibold text-neutral-200 outline-none focus:border-amber-300"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-2xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-xs font-semibold text-neutral-200 outline-none focus:border-amber-300"
          >
            <option value="">All Severities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-2xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-xs font-semibold text-neutral-200 outline-none focus:border-amber-300"
          >
            <option value="">All Statuses</option>
            <option value="reported">Reported</option>
            <option value="verified">Verified</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {hasFilters && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-neutral-400">
              Showing {reports.length} matching report{reports.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset filters
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results: Map View or Cards View */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-3xl border border-neutral-800 bg-neutral-900/90 p-5"
            >
              <div className="flex gap-2">
                <div className="h-5 w-20 rounded-full bg-neutral-800" />
                <div className="h-5 w-16 rounded-full bg-neutral-800" />
              </div>
              <div className="mt-4 h-5 w-3/4 rounded-lg bg-neutral-800" />
              <div className="mt-2 h-4 w-full rounded-lg bg-neutral-800/70" />
              <div className="mt-1.5 h-4 w-2/3 rounded-lg bg-neutral-800/70" />
              <div className="mt-8 h-9 w-full rounded-full bg-neutral-800" />
            </div>
          ))}
        </div>
      ) : viewMode === 'map' ? (
        <div className="space-y-3 rounded-3xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-300">
            <span className="font-bold">
              Barangay Matiao Issue Map ({pinnedCount} pinned of {reports.length} reports)
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> High
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300" /> Medium / In Progress
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-lime-300" /> Resolved / Low
              </span>
            </div>
          </div>
          <MatiaoMap mode="view" reports={reports} heightClass="h-[460px]" />
          {pinnedCount === 0 && (
            <p className="text-center text-xs text-neutral-400">
              No reports have map pins yet. Click <strong>New Report → Open Map</strong> to pin an exact streetlight or road hazard!
            </p>
          )}
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-800 bg-neutral-900/40 px-6 py-16 text-center">
          <p className="text-base font-bold text-white">No matching reports found</p>
          <p className="mt-1 text-xs text-neutral-400">
            {hasFilters
              ? 'Try clearing your search or filter selections.'
              : 'Click "New Report" to log a street or lighting issue.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {reports.map((report) => {
            const canModify =
              isAdmin ||
              (report.user_id === user?.id && report.status === 'reported')
            return (
              <ReportCard
                key={report.id}
                report={report}
                canModify={canModify}
                isAdmin={isAdmin}
                onEdit={onEditReport}
                onDelete={onDeleteReport}
                onQuickStatusChange={onQuickStatusChange}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
