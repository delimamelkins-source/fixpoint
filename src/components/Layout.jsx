import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  Settings,
  LogOut,
  Plus,
  ShieldCheck,
  User,
  Globe,
  Megaphone,
  Sun,
  Moon,
  Menu,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import NotificationBell from './NotificationBell'

export default function Layout({ onOpenCreate }) {
  const { profile, isAdmin, signOut } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const location = useLocation()

  // Desktop starts expanded; mobile starts collapsed and slides out when toggled
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/reports', label: 'Reports', icon: ClipboardList },
    { to: '/community', label: 'Public', icon: Globe },
    { to: '/news', label: 'News', icon: Megaphone },
    { to: '/profile', label: 'Profile', icon: User },
    ...(isAdmin ? [{ to: '/admin', label: 'Manage', icon: Settings }] : []),
  ]

  const currentNav =
    navItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || navItems[0]

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full w-24 flex-col justify-between border-r border-neutral-800 bg-neutral-900 select-none">
      <div>
        {/* Top Logo Tile */}
        <Link
          to="/"
          onClick={() => {
            if (isMobile) setMobileOpen(false)
          }}
          className="flex h-16 items-center justify-center border-b border-neutral-800 transition hover:bg-neutral-800/40"
          title="Go to Dashboard"
        >
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-sm">
            <img
              src="/fixpoint-logo.png"
              alt="Flare Logo"
              className="h-full w-full object-contain"
            />
          </div>
        </Link>

        {/* Stacked Icon-over-Label Nav Rail */}
        <nav className="py-2">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => {
                if (isMobile) setMobileOpen(false)
              }}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1.5 px-2 py-3.5 text-center text-[11px] font-bold transition ${
                  isActive
                    ? 'bg-amber-300 text-neutral-950'
                    : 'text-neutral-400 hover:bg-neutral-800/70 hover:text-white'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span className="leading-tight">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Sign Out inside rail */}
      <div className="border-t border-neutral-800 p-2">
        <button
          type="button"
          onClick={() => signOut()}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-[10px] font-bold text-neutral-400 transition hover:bg-neutral-800 hover:text-rose-400 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-neutral-950 text-neutral-100">
      {/* Desktop Collapsible Left Icon-Rail Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-all duration-200 ${
          desktopOpen ? 'w-24' : 'w-0 overflow-hidden'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Slide-Out Left Icon-Rail Sidebar */}
      {mobileOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false)
          }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs md:hidden"
        >
          <aside className="h-full w-24 shadow-2xl">{sidebarContent(true)}</aside>
        </div>
      )}

      {/* Right Main Column (Top Bar + Page Content) */}
      <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-12">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-neutral-800/80 bg-neutral-950/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            {/* Hamburger toggles sidebar on Desktop AND Mobile */}
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 768) {
                  setDesktopOpen((v) => !v)
                } else {
                  setMobileOpen((v) => !v)
                }
              }}
              aria-label="Toggle sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-200 transition hover:border-amber-300 hover:text-amber-300 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div>
              <span className="block text-base font-extrabold tracking-tight text-white leading-tight">
                {currentNav.label}
              </span>
              <span className="block text-[11px] font-medium text-neutral-400">
                Flare · Brgy. Matiao, Mati City
              </span>
            </div>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="hidden items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 sm:flex">
              {isAdmin ? (
                <ShieldCheck className="h-4 w-4 text-lime-300" />
              ) : (
                <User className="h-4 w-4 text-neutral-400" />
              )}
              <div className="text-left leading-tight">
                <p className="max-w-[130px] truncate text-xs font-semibold text-white">
                  {profile?.full_name || 'Resident'}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  {profile?.role || 'resident'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300 transition hover:border-amber-300 hover:text-amber-300 cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <NotificationBell />
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 sm:pt-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Floating "+ Report" Pill FAB */}
      <button
        type="button"
        onClick={onOpenCreate}
        className="fixed bottom-5 right-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-5 py-3 text-xs font-extrabold text-neutral-950 shadow-xl shadow-black/60 transition hover:bg-amber-200 active:scale-95 md:hidden cursor-pointer"
      >
        <Plus className="h-4 w-4" strokeWidth={2.75} />
        <span>Report</span>
      </button>
    </div>
  )
}
