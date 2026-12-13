import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Clock,
  Wrench,
  CheckCircle2,
  ArrowRight,
  Plus,
  Loader2,
  AlertCircle,
  BarChart3,
  MapPin,
  Calendar,
  Tag,
  Megaphone,
  Pin,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  LabelList,
} from 'recharts'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import ReportCard from '../components/ReportCard'

const STATUS_COLORS = {
  reported: '#fcd34d',
  verified: '#60a5fa',
  in_progress: '#5eead4',
  resolved: '#bef264',
  rejected: '#a3a3a3',
}

export default function DashboardPage({
  refreshKey,
  onOpenCreate,
  onEditReport,
  onDeleteReport,
  onQuickStatusChange,
}) {
  const { user, profile, isAdmin } = useAuth()
  const { isDark } = useTheme()
  const chartTickColor = isDark ? '#a3a3a3' : '#525252'
  const chartLabelColor = isDark ? '#e5e5e5' : '#171717'
  const chartAmberColor = isDark ? '#fcd34d' : '#d97706'
  const [kpis, setKpis] = useState(null)
  const [recentReports, setRecentReports] = useState([])
  const [publicReports, setPublicReports] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [categoryStats, setCategoryStats] = useState([])
  const [statusStats, setStatusStats] = useState([])
  const [hoveredCategory, setHoveredCategory] = useState(null)
  const [hoveredStatus, setHoveredStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      setLoading(true)
      setError('')
      try {
        const [kpiRes, recentRes, chartRes, catsRes, pubRes, annRes] = await Promise.all([
          supabase.from('v_dashboard_kpis').select('*').single(),
          supabase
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
            .limit(6),
          supabase
            .from('issue_reports')
            .select('status, issue_categories(name)'),
          supabase.from('issue_categories').select('name').order('name'),
          supabase.rpc('get_public_reports'),
          supabase
            .from('announcements')
            .select('*')
            .order('is_pinned', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(3),
        ])

        if (kpiRes.error) throw kpiRes.error
        if (recentRes.error) throw recentRes.error
        if (chartRes.error) throw chartRes.error
        if (!active) return

        setKpis(kpiRes.data)
        setRecentReports(recentRes.data || [])
        setPublicReports(pubRes.data || [])
        setAnnouncements(annRes.data || [])

        // Pre-seed all categories with 0 so zero-count categories still appear
        const catMap = {}
        ;(catsRes.data || []).forEach((c) => {
          catMap[c.name] = 0
        })
        const stMap = {
          reported: 0,
          verified: 0,
          in_progress: 0,
          resolved: 0,
          rejected: 0,
        }

        ;(chartRes.data || []).forEach((row) => {
          const catName = row.issue_categories?.name || 'Other'
          catMap[catName] = (catMap[catName] || 0) + 1
          if (stMap[row.status] !== undefined) {
            stMap[row.status] += 1
          }
        })

        setCategoryStats(
          Object.entries(catMap).map(([name, count]) => ({
            name: name.replace(' & ', '/'),
            count,
          }))
        )
        setStatusStats(
          Object.entries(stMap).map(([key, count]) => ({
            key,
            name: key === 'in_progress' ? 'in-progress' : key,
            count,
          }))
        )
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dashboard data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [refreshKey])

  const kpiCards = [
    {
      label: 'Open',
      value: kpis?.open_reports ?? 0,
      sub: 'Reported & verified',
      icon: Clock,
      bg: 'bg-amber-300 text-neutral-950',
      to: '/reports?status=reported',
    },
    {
      label: 'In Progress',
      value: kpis?.in_progress_reports ?? 0,
      sub: 'Crew dispatched',
      icon: Wrench,
      bg: 'bg-teal-300 text-neutral-950',
      to: '/reports?status=in_progress',
    },
    {
      label: 'High Severity',
      value: kpis?.high_severity_open ?? 0,
      sub: 'Urgent hazards',
      icon: AlertTriangle,
      bg: 'bg-rose-400 text-neutral-950',
      to: '/reports?severity=high',
    },
    {
      label: 'Resolved',
      value: kpis?.resolved_this_month ?? 0,
      sub: 'This month',
      icon: CheckCircle2,
      bg: 'bg-lime-300 text-neutral-950',
      to: '/reports?status=resolved',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Greeting Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
            {isAdmin
              ? 'Barangay Matiao · Admin Overview'
              : `Barangay Matiao · ${profile?.puroks?.name || 'Resident Dashboard'}`}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Hello, {profile?.full_name?.split(' ')[0] || 'Neighbor'}!
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            {isAdmin
              ? 'Live barangay-wide metrics powered by PostgreSQL View v_dashboard_kpis.'
              : 'Track your submitted street, lighting, and drainage reports in real time.'}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2.5">
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-xs font-bold text-neutral-200 transition hover:border-amber-300 hover:text-amber-300"
          >
            View All Reports
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-5 py-2.5 text-xs font-extrabold text-neutral-950 shadow-lg shadow-amber-300/15 transition hover:bg-amber-200 active:scale-95 cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={2.75} />
            Report Street Issue
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 4 Color-Coded Clickable KPI Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpiCards.map(({ label, value, sub, icon: Icon, bg, to }) => (
          <Link
            key={label}
            to={to}
            className={`block rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-lg transition hover:-translate-y-1 hover:shadow-xl active:scale-[0.98] ${bg}`}
          >
            <div className="keep-dark-pill mb-4 hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 text-white">
              <Icon className="h-5 w-5" />
            </div>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {loading ? '—' : value}
            </p>
            <p className="mt-1.5 text-xs font-extrabold uppercase tracking-wide">
              {label}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold opacity-75">{sub}</p>
          </Link>
        ))}
      </section>

      {/* Open-Source Recharts Analytics Section */}
      {!loading && (kpis?.total_reports ?? 0) > 0 && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-amber-300" />
                <h2 className="text-sm font-extrabold text-white">
                  Reports by Category
                </h2>
              </div>
              <span className="rounded-full border border-neutral-800 bg-neutral-950 px-3 py-1 text-xs font-bold text-amber-300">
                {hoveredCategory
                  ? `${hoveredCategory.name}: ${hoveredCategory.count}`
                  : `Total: ${kpis?.total_reports ?? 0}`}
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryStats}
                  margin={{ top: 22, right: 8, left: -24, bottom: 0 }}
                  onMouseMove={(state) => {
                    const label = state?.activeLabel
                    if (label) {
                      const match = categoryStats.find((c) => c.name === label)
                      if (match) setHoveredCategory(match)
                    }
                  }}
                  onMouseLeave={() => setHoveredCategory(null)}
                >
                  <XAxis
                    dataKey="name"
                    interval={0}
                    tickFormatter={(val) =>
                      val
                        .replace('Drainage/Canal', 'Drainage')
                        .replace('Road/Pothole', 'Pothole')
                        .replace('Road Obstruction', 'Obstruction')
                        .replace('Signage/Guardrail', 'Signage')
                    }
                    tick={{ fill: chartTickColor, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: chartTickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Bar
                    dataKey="count"
                    fill={chartAmberColor}
                    radius={[10, 10, 0, 0]}
                    minPointSize={3}
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey="count"
                      position="top"
                      fill={chartLabelColor}
                      fontSize={12}
                      fontWeight={700}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-lime-300" />
                <h2 className="text-sm font-extrabold text-white">
                  Reports by Status
                </h2>
              </div>
              <span className="rounded-full border border-neutral-800 bg-neutral-950 px-3 py-1 text-xs font-bold capitalize text-lime-300">
                {hoveredStatus
                  ? `${hoveredStatus.name}: ${hoveredStatus.count}`
                  : `Total: ${kpis?.total_reports ?? 0}`}
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={statusStats}
                  margin={{ top: 22, right: 8, left: -24, bottom: 0 }}
                  onMouseMove={(state) => {
                    const label = state?.activeLabel
                    if (label) {
                      const match = statusStats.find((s) => s.name === label)
                      if (match) setHoveredStatus(match)
                    }
                  }}
                  onMouseLeave={() => setHoveredStatus(null)}
                >
                  <XAxis
                    dataKey="name"
                    interval={0}
                    tickFormatter={(val) =>
                      val
                        .replace('Drainage/Canal', 'Drainage')
                        .replace('Road/Pothole', 'Pothole')
                        .replace('Road Obstruction', 'Obstruction')
                        .replace('Signage/Guardrail', 'Signage')
                    }
                    tick={{ fill: chartTickColor, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: chartTickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Bar
                    dataKey="count"
                    radius={[10, 10, 0, 0]}
                    minPointSize={3}
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey="count"
                      position="top"
                      fill={chartLabelColor}
                      fontSize={12}
                      fontWeight={700}
                    />
                    {statusStats.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={STATUS_COLORS[entry.key] || '#fcd34d'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* Barangay Matiao News & Advisories Section */}
      {!loading && announcements.length > 0 && (
        <section className="rounded-3xl border border-neutral-800 bg-neutral-900 p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-amber-300" />
              <h2 className="text-sm font-extrabold text-white">
                Barangay Matiao News &amp; Advisories
              </h2>
            </div>
            <Link
              to="/news"
              className="text-xs font-bold text-amber-300 hover:underline shrink-0"
            >
              View all news
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {announcements.map((a) => (
              <Link
                key={a.id}
                to="/news"
                className="block rounded-2xl border border-neutral-800 bg-neutral-950 p-4 transition hover:border-amber-300/60"
              >
                <div className="mb-2 flex items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      a.category === 'emergency'
                        ? 'bg-rose-400 text-neutral-950'
                        : a.category === 'maintenance'
                          ? 'bg-teal-300 text-neutral-950'
                          : a.category === 'event'
                            ? 'bg-lime-300 text-neutral-950'
                            : 'bg-amber-300 text-neutral-950'
                    }`}
                  >
                    {a.category}
                  </span>
                  {a.is_pinned && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                      <Pin className="h-2.5 w-2.5" />
                      Pinned
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-extrabold text-white line-clamp-2">
                  {a.title}
                </h3>
                <p className="mt-1 text-xs text-neutral-400 line-clamp-2">
                  {a.content}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recent Reports Section (Shows ALL public Barangay Matiao reports for Residents, full Admin cards for Admins) */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Recent Reports Across Barangay Matiao
            </h2>
            <p className="text-xs text-neutral-400">
              {isAdmin
                ? 'Latest reports submitted by residents with 1-click status controls.'
                : 'Live public feed of all street & lighting issues reported in Barangay Matiao.'}
            </p>
          </div>
          <Link
            to={isAdmin ? '/reports' : '/community'}
            className="text-xs font-bold text-amber-300 hover:underline shrink-0"
          >
            See all
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-3xl border border-neutral-800 bg-neutral-900/90 p-5"
              >
                <div className="flex gap-2">
                  <div className="h-5 w-20 rounded-full bg-neutral-800" />
                  <div className="h-5 w-16 rounded-full bg-neutral-800" />
                </div>
                <div className="mt-4 h-5 w-3/4 rounded-lg bg-neutral-800" />
                <div className="mt-2 h-4 w-full rounded-lg bg-neutral-800/70" />
                <div className="mt-8 h-9 w-full rounded-full bg-neutral-800" />
              </div>
            ))}
          </div>
        ) : isAdmin ? (
          recentReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-800 bg-neutral-900/40 px-6 py-14 text-center">
              <p className="text-base font-bold text-white">No reports yet</p>
              <p className="mt-1 max-w-sm text-xs text-neutral-400">
                Spotted a busted streetlight, clogged canal, or pothole in Barangay Matiao?
                Submit your first report now.
              </p>
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-5 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Report an Issue
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recentReports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  canModify={true}
                  isAdmin={true}
                  onEdit={onEditReport}
                  onDelete={onDeleteReport}
                  onQuickStatusChange={onQuickStatusChange}
                />
              ))}
            </div>
          )
        ) : publicReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-800 bg-neutral-900/40 px-6 py-14 text-center">
            <p className="text-base font-bold text-white">No reports yet</p>
            <p className="mt-1 max-w-sm text-xs text-neutral-400">
              Spotted a busted streetlight, clogged canal, or pothole in Barangay Matiao?
              Submit your first report now.
            </p>
            <button
              type="button"
              onClick={onOpenCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-5 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-200 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Report an Issue
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {publicReports.map((r) => {
              const cardTheme =
                r.status === 'resolved'
                  ? 'bg-lime-300 text-neutral-950'
                  : r.severity === 'high'
                    ? 'bg-rose-400 text-neutral-950'
                    : r.severity === 'medium' || r.status === 'in_progress'
                      ? 'bg-amber-300 text-neutral-950'
                      : 'bg-lime-200 text-neutral-950'

              const statusText =
                r.status === 'in_progress'
                  ? 'Fixing'
                  : r.status === 'resolved'
                    ? 'Fixed'
                    : r.status

              return (
                <article
                  key={r.id}
                  className={`flex flex-col justify-between rounded-3xl p-5 shadow-lg ${cardTheme}`}
                >
                  <div>
                    <div className="mb-3 flex flex-wrap items-center gap-1.5">
                      <span className="keep-dark-pill rounded-full bg-neutral-950 px-3 py-1 text-[11px] font-bold text-white">
                        {r.category_name}
                      </span>
                      <span className="rounded-full bg-neutral-950/15 px-2.5 py-1 text-[11px] font-bold uppercase">
                        {statusText}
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
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-full bg-white/90 px-3.5 py-2 text-xs font-bold text-neutral-900">
                    <span>#{r.id}</span>
                    <span className="uppercase">{r.severity}</span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
