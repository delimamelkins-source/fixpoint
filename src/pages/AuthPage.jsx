import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Loader2, CheckCircle2, Globe, Sun, Moon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { isSupabaseConfigured } from '../lib/supabase'

export default function AuthPage() {
  const { signIn, signUp } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')

    if (!isSupabaseConfigured) {
      setError('Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.')
      return
    }

    if (mode === 'register' && fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'register') {
        const res = await signUp({ email, password, fullName, phone })
        if (!res.session) {
          setNotice('Account created! Check your email to confirm, or sign in if email confirmation is disabled.')
          setMode('login')
        }
      } else {
        await signIn({ email, password })
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-neutral-950 px-4 py-10">
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="fixed right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-amber-300 cursor-pointer"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-3xl bg-white p-2 shadow-lg shadow-amber-300/15">
            <img
              src="/fixpoint-logo.png"
              alt="Flare Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Flare · Matiao
          </h1>
          <p className="mt-1 max-w-xs text-sm text-neutral-400">
            Report broken streetlights and road hazards across Barangay Matiao.
          </p>
        </div>

        {/* Config Reminder */}
        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-xs text-amber-200">
            <p className="font-bold">Connect Supabase to sign in</p>
            <p className="mt-1 text-amber-200/80">
              Copy <code className="rounded bg-neutral-900 px-1 py-0.5">.env.example</code> to{' '}
              <code className="rounded bg-neutral-900 px-1 py-0.5">.env.local</code> and add your
              Supabase URL and Anon Key, then restart Vite.
            </p>
          </div>
        )}

        {/* Auth Card */}
        <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl">
          {/* Smooth Sliding Mode Toggle Pills */}
          <div className="relative mb-6 grid grid-cols-2 rounded-full border border-neutral-800/80 bg-neutral-950 p-1">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-amber-300 shadow-sm transition-transform duration-300 ease-out ${
                mode === 'register' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={`relative z-10 rounded-full py-2 text-sm font-bold transition-colors duration-200 cursor-pointer ${
                mode === 'login'
                  ? 'text-neutral-950'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={`relative z-10 rounded-full py-2 text-sm font-bold transition-colors duration-200 cursor-pointer ${
                mode === 'register'
                  ? 'text-neutral-950'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-3 text-xs font-medium text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-lime-400/40 bg-lime-400/10 p-3 text-xs font-medium text-lime-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Smoothly animated Register-only fields */}
            <div
              className={`grid transition-all duration-300 ease-out ${
                mode === 'register'
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0 -mb-4 pointer-events-none'
              }`}
            >
              <div className="overflow-hidden">
                <div className="space-y-4 pb-0.5">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-300">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required={mode === 'register'}
                      tabIndex={mode === 'register' ? 0 : -1}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Juan Dela Cruz"
                      className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-300">
                      Mobile Number (optional)
                    </label>
                    <input
                      type="tel"
                      tabIndex={mode === 'register' ? 0 : -1}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0917-123-4567"
                      className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-300">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="resident@barangay.ph"
                className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-300">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-300 py-3 text-sm font-extrabold text-neutral-950 transition hover:bg-amber-200 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Resident Account'}
            </button>
          </form>
        </div>

        <div className="mt-4 text-center">
          <Link
            to="/community"
            className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-5 py-2.5 text-xs font-bold text-neutral-200 transition hover:border-amber-300 hover:text-amber-300"
          >
            <Globe className="h-3.5 w-3.5 text-amber-300" />
            View Public Barangay Matiao Reports &amp; News
          </Link>
        </div>

        <p className="mt-4 text-center text-xs text-neutral-500">
          New accounts start as <span className="font-semibold text-neutral-300">Resident</span>.
          Admins are promoted via Supabase SQL.
        </p>
      </div>
    </div>
  )
}
