import { useEffect, useState } from 'react'
import { User, MapPin, Phone, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function ProfilePage({ puroks }) {
  const { user, profile, isAdmin, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [purokId, setPurokId] = useState('')
  const [streetAddress, setStreetAddress] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedMsg, setSavedMsg] = useState('')

  useEffect(() => {
    if (!profile) return
    setFullName(profile.full_name || '')
    setPhone(profile.phone || '')
    setPurokId(profile.purok_id ? String(profile.purok_id) : '')
    setStreetAddress(profile.street_address || '')
  }, [profile])

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    setSavedMsg('')

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }

    setSaving(true)
    try {
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          purok_id: purokId ? Number(purokId) : null,
          street_address: streetAddress.trim() || null,
        })
        .eq('id', user.id)

      if (updateErr) throw updateErr
      await refreshProfile()
      setSavedMsg('Profile saved! Your home purok will auto-select when reporting issues.')
      toast.success('Profile updated!')
    } catch (err) {
      setError(err.message || 'Could not update profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header Card */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-neutral-800 bg-neutral-900 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-300 text-neutral-950">
            {isAdmin ? <ShieldCheck className="h-7 w-7" /> : <User className="h-7 w-7" />}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">
              {profile?.full_name || 'Resident Profile'}
            </h1>
            <p className="text-xs text-neutral-400">{user?.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                  isAdmin
                    ? 'bg-lime-300 text-neutral-950'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {profile?.role || 'resident'}
              </span>
              {profile?.puroks?.name && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                  <MapPin className="h-3 w-3" />
                  {profile.puroks.name}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="hidden sm:block rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-xs text-neutral-400">
          <p className="font-bold text-white">Barangay Matiao Hall</p>
          <p className="mt-0.5">City of Mati, Davao Oriental</p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-amber-300 font-semibold">
            <Phone className="h-3 w-3" /> (087) 388-4767
          </p>
        </div>
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-3xl border border-neutral-800 bg-neutral-900 p-6"
      >
        <div>
          <h2 className="text-base font-extrabold text-white">
            Resident Details &amp; Home Purok
          </h2>
          <p className="text-xs text-neutral-400">
            Setting your home purok pre-fills new streetlight &amp; road issue reports for faster filing.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-3 text-xs font-medium text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {savedMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-lime-400/40 bg-lime-400/10 p-3 text-xs font-medium text-lime-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-neutral-300">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Juan Dela Cruz"
              className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-neutral-300">
              Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0917-123-4567"
              className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-neutral-300">
            Home Purok (Barangay Matiao)
          </label>
          <select
            value={purokId}
            onChange={(e) => setPurokId(e.target.value)}
            className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-300"
          >
            <option value="">Select your home purok...</option>
            {puroks.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.zone_leader ? ` (${p.zone_leader})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-neutral-300">
            Street / House Landmark (optional)
          </label>
          <input
            type="text"
            value={streetAddress}
            onChange={(e) => setStreetAddress(e.target.value)}
            placeholder="e.g., Near Matiao Covered Court / Mini Market"
            className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-amber-300 px-6 py-3 sm:py-2.5 text-xs font-extrabold text-neutral-950 transition hover:bg-amber-200 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  )
}
