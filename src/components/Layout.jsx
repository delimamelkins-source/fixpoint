import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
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
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import NotificationBell from './NotificationBell'

export default function Layout({ onOpenCreate }) {
  const { profile, isAdmin, signOut } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/reports', label: 'Reports', icon: ClipboardList },
    { to: '/community', label: 'Public', icon: Globe },
    { to: '/news', label: 'News', icon: Megaphone },
    { to: '/profile', label: 'Profile', icon: User },
    ...(isAdmin ? [{ to: '/admin', label: 'Manage', icon: Settings }] : []),
  ]

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 pb-24 md:pb-12">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-neutral-800/80 bg-neutral-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          {/* Left: Mobile Hamburger + Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-200 transition hover:border-amber-300 hover:text-amber-300 md:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center overflow-hidden rounded-xl sm:rounded-2xl bg-white p-1 shadow-sm">
              <img
                src="/fixpoint-logo.png"
                alt="Flare Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="block text-sm sm:text-base font-extrabold tracking-tight text-white leading-tight">
                Flare
              </span>
              <span className="block text-[11px] font-medium text-neutral-400">
                <span className="sm:hidden">Brgy. Matiao, Mati City</span>
                <span className="hidden sm:inline">Brgy. Matiao, Mati City · (087) 388-4767</span>
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 rounded-full border border-neutral-800 bg-neutral-900/90 p-1 md:flex">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs lg:text-sm font-semibold transition ${
                    isActive
                      ? 'bg-amber-300 text-neutral-950'
                      : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Right Actions (Theme Toggle, Bell, User Badge, Sign Out) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div className="hidden items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 lg:flex">
              {isAdmin ? (
                <ShieldCheck className="h-4 w-4 text-lime-300" />
              ) : (
                <User className="h-4 w-4 text-neutral-400" />
              )}
              <div className="text-left leading-tight">
                <p className="max-w-[120px] truncate text-xs font-semibold text-white">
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
              className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-300 transition hover:bg-neutral-900 hover:text-amber-300 md:border md:border-neutral-800 md:bg-neutral-900 cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <NotificationBell />

            <button
              type="button"
              onClick={() => signOut()}
              title="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-300 transition hover:bg-neutral-900 hover:text-rose-300 md:border md:border-neutral-800 md:bg-neutral-900 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Left Navigation Drawer */}
      {menuOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false)
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs md:hidden"
        >
          <aside className="flex h-full w-72 max-w-[82vw] flex-col justify-between border-r border-neutral-800 bg-neutral-950 p-5 shadow-2xl">
            <div>
              {/* Drawer Header */}
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white p-1">
                    <img
                      src="/fixpoint-logo.png"
                      alt="Flare Logo"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-white leading-tight">Flare</p>
                    <p className="text-[11px] text-neutral-400">Brgy. Matiao, Mati City</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-neutral-300 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* User Role Pill */}
              <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-neutral-800 bg-neutral-900 px-3.5 py-2.5">
                {isAdmin ? (
                  <ShieldCheck className="h-4 w-4 text-lime-300 shrink-0" />
                ) : (
                  <User className="h-4 w-4 text-neutral-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    {profile?.full_name || 'Resident'}
                  </p>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                    {profile?.role || 'resident'}
                  </p>
                </div>
              </div>

              {/* Drawer Nav Links */}
              <nav className="space-y-1">
                {navItems.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                        isActive
                          ? 'bg-amber-300 text-neutral-950'
                          : 'text-neutral-300 hover:bg-neutral-900 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Drawer Footer Actions */}
            <div className="space-y-2 border-t border-neutral-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onOpenCreate()
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-300 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-200 cursor-pointer"
              >
                <Plus className="h-4 w-4" strokeWidth={2.75} />
                Report Street Issue
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  signOut()
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-neutral-800 py-2.5 text-xs font-bold text-rose-300 hover:bg-neutral-900 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-6">
        <Outlet />
      </main>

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
