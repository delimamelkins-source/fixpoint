import { useState, useRef, useEffect } from 'react'
import { MessageCircle, X, Send } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const QUICK_PROMPTS = [
  'How do I report an issue?',
  'Check report status',
  'Emergency hotline',
  'Barangay Matiao officials',
  'List of Puroks',
]

function getBotReply(input) {
  const q = input.toLowerCase()

  if (q.includes('official') || q.includes('kapitan') || q.includes('punong') || q.includes('kagawad')) {
    return (
      'Barangay Matiao Officials (2023–2026):\n' +
      '• Punong Barangay: Rolly Delos Reyes De Vera\n' +
      '• Kagawads: Marlon Ong Engoc, Aureliano Benaning Agbot, Edwin Limocon Miranda, Rogen Neri Cortez, Ruffy Castañas Pandili, Gemmafer Joy Malaya Dela Cruz, Dalisay Balugo Gonzalesz.'
    )
  }

  if (q.includes('contact') || q.includes('hotline') || q.includes('phone') || q.includes('number') || q.includes('call') || q.includes('emergency') || q.includes('hall')) {
    return (
      'Barangay Matiao Hall: (087) 388-4767.\n' +
      'For urgent exposed wires or fallen trees blocking roads, file a High-Severity report on Flare or call the Barangay Hall directly.'
    )
  }

  if (q.includes('purok') || q.includes('zone') || q.includes('area') || q.includes('sitio')) {
    return (
      'Documented & mapped puroks of Barangay Matiao:\n' +
      'Bagong Umaga, Dalisay, Dalisay 1, Dalisay 2, Interco, Mabuhay 2, Mabungahon, Magsasaka, Malinawon, Maliwanag, Mangagawa, Matahimik, Matulungin 2, Pag-asa, Pagkakaisa 1, Pagkakaisa 2, and Pagkakaisa 3.'
    )
  }

  if (q.includes('report') || q.includes('how') || q.includes('submit') || q.includes('streetlight') || q.includes('pothole')) {
    return (
      'To report an issue:\n' +
      '1. Tap "+ Report Street Issue" (or "+ Report" on mobile).\n' +
      '2. Enter the title, Purok, Category, Landmark, and Severity.\n' +
      '3. Attach an optional Photo and Map/GPS Pin, then hit Submit!'
    )
  }

  if (q.includes('status') || q.includes('check') || q.includes('proof') || q.includes('fixed') || q.includes('verify') || q.includes('notify')) {
    return (
      'Track every report through 4 stages: Reported → Verified → Fixing → Fixed.\n' +
      'Admins must upload a Proof of Fix photo before marking an issue Fixed, and you will get an instant Bell notification!'
    )
  }

  if (q.includes('news') || q.includes('announcement') || q.includes('advisory')) {
    return 'Check the News tab or Dashboard Advisories for official Barangay Matiao maintenance schedules and community drives.'
  }

  if (q.includes('hello') || q.includes('hi') || q.includes('hey') || q.includes('kumusta') || q.includes('maayong')) {
    return 'Maayong adlaw! 👋 Ask me about Barangay Matiao officials, hotline (087) 388-4767, puroks, or how to report and track street hazards.'
  }

  return (
    'I can help with Barangay Matiao info! Try tapping one of the quick buttons below—like Emergency hotline, How to report, Check report status, or Barangay Matiao officials.'
  )
}

export default function BarangayChatbot() {
  const { profile } = useAuth()
  const firstName = profile?.full_name?.split(' ')[0]

  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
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
  }, [messages, open])

  function sendText(text) {
    const clean = text.trim()
    if (!clean) return
    const reply = getBotReply(clean)
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: clean },
      { role: 'bot', text: reply },
    ])
    setInput('')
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
            <div ref={bottomRef} />
          </div>

          {/* Quick Prompt Pills (pinned above input just like mockup) */}
          <div className="flex flex-wrap gap-1.5 border-t border-neutral-800/80 px-3 pt-2.5 pb-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendText(q)}
                className="rounded-full border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-[11px] font-semibold text-neutral-300 transition hover:border-amber-300 hover:text-amber-300 cursor-pointer"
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
              placeholder="Type your message..."
              className="flex-1 rounded-full border border-neutral-800 bg-neutral-950 px-4 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
            <button
              type="submit"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-300 text-neutral-950 transition hover:bg-amber-200 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
