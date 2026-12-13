import { useState, useRef, useEffect } from 'react'
import { MessageCircle, X, Send, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const QUICK_PROMPTS = [
  'Live report stats',
  'Latest barangay news',
  'Emergency hotline',
  'Barangay officials',
  'Barangay clearance',
  'How do I report an issue?',
]

const PUROK_NAMES = [
  'Bagong Umaga',
  'Dalisay',
  'Dalisay 1',
  'Dalisay 2',
  'Interco',
  'Mabuhay 2',
  'Mabungahon',
  'Magsasaka',
  'Malinawon',
  'Maliwanag',
  'Mangagawa',
  'Matahimik',
  'Matulungin 2',
  'Pag-asa',
  'Pagkakaisa 1',
  'Pagkakaisa 2',
  'Pagkakaisa 3',
]

async function getSmartBotReply(input) {
  const q = input.toLowerCase().trim()

  // 1. Live Database Stats (Real-time query to Supabase!)
  if (
    q.includes('stat') ||
    q.includes('how many') ||
    q.includes('pila') ||
    q.includes('ilan') ||
    q.includes('summary') ||
    q.includes('count') ||
    q.includes('live report')
  ) {
    try {
      const { data, error } = await supabase.rpc('get_public_reports')
      if (!error && Array.isArray(data)) {
        const total = data.length
        const open = data.filter((r) => r.status === 'reported' || r.status === 'verified').length
        const fixing = data.filter((r) => r.status === 'in_progress').length
        const fixed = data.filter((r) => r.status === 'resolved').length
        const high = data.filter((r) => r.severity === 'high' && r.status !== 'resolved').length
        return (
          `Live Barangay Matiao Report Summary:\n` +
          `• Total Public Reports: ${total}\n` +
          `• Open (Reported/Verified): ${open}\n` +
          `• Currently Fixing: ${fixing}\n` +
          `• Fixed / Resolved: ${fixed}\n` +
          `• Urgent High-Severity Open: ${high}`
        )
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Live Barangay News & Announcements (Real-time query to Supabase!)
  if (
    q.includes('news') ||
    q.includes('announcement') ||
    q.includes('advisory') ||
    q.includes('balita') ||
    q.includes('schedule') ||
    q.includes('update')
  ) {
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('title, category, is_pinned')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(3)
      if (!error && data?.length > 0) {
        const lines = data.map(
          (a) => `• [${a.category.toUpperCase()}] ${a.title}`
        )
        return (
          `Latest Barangay Matiao Advisories:\n${lines.join('\n')}\n\nOpen the News tab to read full details!`
        )
      }
    } catch {
      // Fallback below
    }
    return 'Open the News tab in the left sidebar to read the latest Barangay Matiao advisories and maintenance schedules.'
  }

  // 3. Specific Purok Live Lookup (e.g., "reports in Purok Dalisay")
  const matchedPurok = PUROK_NAMES.find((p) => q.includes(p.toLowerCase()))
  if (matchedPurok && (q.includes('report') || q.includes('issue') || q.includes('status') || q.includes('check'))) {
    try {
      const { data, error } = await supabase.rpc('get_public_reports')
      if (!error && Array.isArray(data)) {
        const hits = data.filter((r) =>
          r.purok_name?.toLowerCase().includes(matchedPurok.toLowerCase())
        )
        if (hits.length === 0) {
          return `No active public reports found in Purok ${matchedPurok} right now! If you spot a hazard there, tap "+ Report Street Issue".`
        }
        const summary = hits
          .slice(0, 3)
          .map((r) => `• #${r.id} ${r.title} (${r.status.replace('_', ' ').toUpperCase()})`)
          .join('\n')
        return `Found ${hits.length} report(s) in Purok ${matchedPurok}:\n${summary}`
      }
    } catch {
      // Fallback below
    }
  }

  // 4. Barangay Officials (English / Bisaya / Tagalog)
  if (
    q.includes('official') ||
    q.includes('kapitan') ||
    q.includes('captain') ||
    q.includes('punong') ||
    q.includes('kagawad') ||
    q.includes('leader') ||
    q.includes('kinsa')
  ) {
    return (
      'Barangay Matiao Officials (2023–2026):\n' +
      '• Punong Barangay: Rolly Delos Reyes De Vera\n' +
      '• Kagawads:\n' +
      '  1. Marlon Ong Engoc\n' +
      '  2. Aureliano Benaning Agbot\n' +
      '  3. Edwin Limocon Miranda\n' +
      '  4. Rogen Neri Cortez\n' +
      '  5. Ruffy Castañas Pandili\n' +
      '  6. Gemmafer Joy Malaya Dela Cruz\n' +
      '  7. Dalisay Balugo Gonzalesz'
    )
  }

  // 5. Emergency & Hotline / Electrical / Fire
  if (
    q.includes('emergency') ||
    q.includes('hotline') ||
    q.includes('contact') ||
    q.includes('phone') ||
    q.includes('number') ||
    q.includes('numero') ||
    q.includes('call') ||
    q.includes('wire') ||
    q.includes('sunog') ||
    q.includes('fire') ||
    q.includes('accident')
  ) {
    return (
      'Barangay Matiao Contacts & Emergency Info:\n' +
      '• Matiao Barangay Hall: (087) 388-4767\n' +
      '• National Emergency (Police / Fire / Medical): 911\n' +
      '• For exposed live electrical wires or fallen poles: keep a safe distance, call (087) 388-4767, and submit a High-Severity report on Flare with a map pin.'
    )
  }

  // 6. Barangay Hall Location & Office Hours
  if (
    q.includes('where') ||
    q.includes('asa') ||
    q.includes('saan') ||
    q.includes('location') ||
    q.includes('address') ||
    q.includes('hall') ||
    q.includes('hours') ||
    q.includes('open') ||
    q.includes('oras')
  ) {
    return (
      'Barangay Matiao Hall:\n' +
      '• Address: Barangay Matiao, City of Mati, Davao Oriental (near Matiao Covered Court & Mini Market)\n' +
      '• Regular Office Hours: Monday–Friday, 8:00 AM – 5:00 PM\n' +
      '• Telephone: (087) 388-4767'
    )
  }

  // 7. Barangay Documents (Clearance, Residency, Indigency)
  if (
    q.includes('clearance') ||
    q.includes('indigency') ||
    q.includes('residency') ||
    q.includes('permit') ||
    q.includes('cedula') ||
    q.includes('document') ||
    q.includes('certificate')
  ) {
    return (
      'Barangay Matiao Certificates (Clearance, Residency, Indigency):\n' +
      '1. Secure a Purok endorsement/clearance from your Purok President.\n' +
      '2. Bring 1 valid government or school ID to Matiao Barangay Hall (Mon–Fri, 8 AM–5 PM).\n' +
      '3. For inquiries, call (087) 388-4767.'
    )
  }

  // 8. List of Puroks
  if (q.includes('purok') || q.includes('zone') || q.includes('sitio') || matchedPurok) {
    return (
      'Documented & mapped puroks of Barangay Matiao (17):\n' +
      PUROK_NAMES.join(', ') +
      '.\n\nTip: Set your Home Purok in the Profile tab so it auto-fills every new report!'
    )
  }

  // 9. How to Report / Photo / Map Pin
  if (
    q.includes('report') ||
    q.includes('how') ||
    q.includes('unsaon') ||
    q.includes('paano') ||
    q.includes('submit') ||
    q.includes('streetlight') ||
    q.includes('pothole') ||
    q.includes('canal') ||
    q.includes('drainage') ||
    q.includes('map') ||
    q.includes('gps')
  ) {
    return (
      'How to report a street issue on Flare:\n' +
      '1. Tap "+ Report Street Issue" (or "+ Report" on mobile).\n' +
      '2. Enter Title, Purok, Category, Landmark, and Severity.\n' +
      '3. Attach an optional Photo (auto-compressed for fast mobile data!) and drop a Barangay Matiao Map Pin or tap "My GPS".\n' +
      '4. Check Hazard Tags and click Submit!'
    )
  }

  // 10. Status Tracking, Proof of Fix & Notifications
  if (
    q.includes('status') ||
    q.includes('check') ||
    q.includes('proof') ||
    q.includes('fixed') ||
    q.includes('verify') ||
    q.includes('notify') ||
    q.includes('bell') ||
    q.includes('track')
  ) {
    return (
      'Repair Status & Proof of Fix:\n' +
      '• Every report moves through 4 steps: Reported → Verified → Fixing → Fixed.\n' +
      '• Before an Admin can mark a report Fixed, they must upload a Proof of Fix photo.\n' +
      '• You receive an instant notification in the top Bell icon every time your status updates!'
    )
  }

  // 11. Light / Dark Mode or Account Help
  if (q.includes('light') || q.includes('dark') || q.includes('theme') || q.includes('mode')) {
    return 'Click the Sun / Moon icon in the top-right header anytime to switch between Dark Mode and Light Mode. Your preference is saved automatically!'
  }

  if (q.includes('thank') || q.includes('salamat') || q.includes('ty')) {
    return 'Walang anuman, neighbor! 😊 Let me know anytime if you need help with Barangay Matiao info or reporting an issue.'
  }

  if (
    q.includes('hello') ||
    q.includes('hi') ||
    q.includes('hey') ||
    q.includes('kumusta') ||
    q.includes('maayong') ||
    q.includes('good morning') ||
    q.includes('good afternoon')
  ) {
    return 'Maayong adlaw! 👋 I am AxFlare. Ask me for live report stats, latest barangay news, officials, Barangay Clearance info, hotline numbers, or how to report a streetlight!'
  }

  return (
    'Here is what I can answer for you:\n' +
    '• "Live report stats" or "Reports in Purok Dalisay"\n' +
    '• "Latest barangay news"\n' +
    '• "Barangay officials" & "List of Puroks"\n' +
    '• "Emergency hotline" & "Barangay Hall hours"\n' +
    '• "Barangay clearance" requirements\n' +
    '• "How do I report an issue?" & "Proof of Fix"'
  )
}

export default function BarangayChatbot() {
  const { profile } = useAuth()
  const firstName = profile?.full_name?.split(' ')[0]

  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [messages, setMessages] = useState(() => [
    {
      role: 'bot',
      text: `Maayong adlaw${firstName ? `, ${firstName}` : ''}! I am AxFlare. What can I help you with?`,
    },
  ])
  const bottomRef = useRef(null)

  useEffect(() => {
    if (firstName && messages.length === 1 && !messages[0].text.includes(firstName)) {
      setMessages([
        {
          role: 'bot',
          text: `Maayong adlaw, ${firstName}! I am AxFlare. What can I help you with?`,
        },
      ])
    }
  }, [firstName])

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open, thinking])

  async function sendText(text) {
    const clean = text.trim()
    if (!clean || thinking) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: clean }])
    setThinking(true)
    try {
      const reply = await getSmartBotReply(clean)
      setMessages((prev) => [...prev, { role: 'bot', text: reply }])
    } finally {
      setThinking(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    sendText(input)
  }

  return (
    <>
      {/* Floating Yellow AxFlare Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="AxFlare — Your Brgy. Matiao street guide"
        className="fixed bottom-5 left-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-amber-300 text-neutral-950 shadow-2xl shadow-black/40 transition hover:scale-105 hover:bg-amber-200 md:bottom-6 md:left-auto md:right-6 cursor-pointer"
      >
        {open ? <X className="h-5 w-5" strokeWidth={2.5} /> : <MessageCircle className="h-5 w-5" strokeWidth={2.5} />}
      </button>

      {/* AxFlare Chat Window */}
      {open && (
        <div className="fixed bottom-20 left-4 right-4 z-50 flex max-h-[72vh] flex-col overflow-hidden rounded-3xl border border-neutral-800 bg-neutral-900 shadow-2xl shadow-black/60 md:bottom-20 md:left-auto md:right-6 md:w-96">
          {/* Yellow Header */}
          <div className="flex items-center justify-between bg-amber-300 px-4 py-3.5 text-neutral-950">
            <div className="flex items-center gap-2.5">
              <div className="keep-dark-pill flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950 text-amber-300">
                <MessageCircle className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-extrabold leading-tight">AxFlare</p>
                <p className="text-[11px] font-semibold opacity-80">
                  Your Brgy. Matiao street guide
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 transition hover:bg-neutral-950/10 cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-amber-300 font-bold text-neutral-950'
                      : 'border border-neutral-800 bg-neutral-950 text-neutral-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl border border-neutral-800 bg-neutral-950 px-3.5 py-2 text-neutral-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
                  <span>Checking Barangay Matiao records...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Prompt Pills */}
          <div className="flex flex-wrap gap-1.5 border-t border-neutral-800/80 px-3 pt-2.5 pb-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={thinking}
                onClick={() => sendText(q)}
                className="rounded-full border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-[11px] font-semibold text-neutral-300 transition hover:border-amber-300 hover:text-amber-300 disabled:opacity-50 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 p-3 pt-1.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English, Bisaya, or Tagalog..."
              className="flex-1 rounded-full border border-neutral-800 bg-neutral-950 px-4 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
            <button
              type="submit"
              disabled={thinking}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-300 text-neutral-950 transition hover:bg-amber-200 disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
