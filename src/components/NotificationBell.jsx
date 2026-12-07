import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, Wrench, CheckCircle2, ShieldAlert, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

function getStatusIcon(status) {
  if (status === 'resolved') return <CheckCircle2 className="h-4 w-4 text-lime-300" />
  if (status === 'in_progress') return <Wrench className="h-4 w-4 text-teal-300" />
  if (status === 'rejected') return <ShieldAlert className="h-4 w-4 text-rose-400" />
  return <Clock className="h-4 w-4 text-amber-300" />
}

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const panelRef = useRef(null)

  const unreadCount = items.filter((n) => !n.is_read).length

  // Load initial notifications & subscribe to Supabase Realtime inserts
  useEffect(() => {
    if (!supabase || !user?.id) return

    let active = true

    async function fetchNotifications() {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(15)

      if (!error && active) {
        setItems(data || [])
      }
    }

    fetchNotifications()

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const incoming = payload.new
          setItems((prev) => [incoming, ...prev].slice(0, 15))
          toast.info(incoming.title, {
            description: incoming.message,
            duration: 6000,
          })
        }
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [user?.id])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  async function markOneRead(item) {
    setOpen(false)
    if (!item.is_read) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
      )
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', item.id)
    }
    navigate('/reports')
  }

  async function markAllRead() {
    if (unreadCount === 0) return
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false)
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-neutral-300 transition hover:bg-neutral-900 hover:text-amber-300 md:border md:border-neutral-800 md:bg-neutral-900 cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-3xl border border-neutral-800 bg-neutral-900 shadow-2xl shadow-black/70 z-50">
          <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-white">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-neutral-800/80">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-neutral-400">
                No status updates yet. You&apos;ll be notified here when Barangay Matiao updates your reports.
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markOneRead(n)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-neutral-800/70 cursor-pointer ${
                    n.is_read ? 'opacity-70' : 'bg-amber-300/5'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {getStatusIcon(n.status_snapshot)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-extrabold text-white">
                        {n.title}
                      </p>
                      {!n.is_read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-amber-300" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-300">
                      {n.message}
                    </p>
                    <p className="mt-1 text-[10px] text-neutral-500">
                      {new Date(n.created_at).toLocaleString('en-PH', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
