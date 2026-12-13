import { useState, useRef, useEffect } from 'react'
import { MessageCircle, X, Send, Sparkles } from 'lucide-react'

const QUICK_PROMPTS = [
  'Who are the Barangay Matiao officials?',
  'Barangay Hall contact & hotline',
  'How do I report a streetlight?',
  'List of Barangay Matiao puroks',
  'How does Proof of Fix work?',
]

function getBotReply(input) {
  const q = input.toLowerCase()

  if (q.includes('official') || q.includes('kapitan') || q.includes('punong') || q.includes('kagawad')) {
    return (
      'Barangay Matiao Officials (2023–2026 term):\n' +
      '• Punong Barangay: Rolly Delos Reyes De Vera\n' +
      '• Kagawads: Marlon Ong Engoc, Aureliano Benaning Agbot, Edwin Limocon Miranda, Rogen Neri Cortez, Ruffy Castañas Pandili, Gemmafer Joy Malaya Dela Cruz, and Dalisay Balugo Gonzalesz.'
    )
  }

  if (q.includes('contact') || q.includes('hotline') || q.includes('phone') || q.includes('number') || q.includes('call') || q.includes('emergency') || q.includes('hall')) {
    return (
      'Barangay Matiao Hall\n' +
      '• Location: Barangay Matiao, City of Mati, Davao Oriental\n' +
      '• Telephone / Hotline: (087) 388-4767\n' +
      '• For urgent exposed wires or road hazards, file a High-Severity report on Flare or call the Barangay Hall directly.'
    )
  }

  if (q.includes('purok') || q.includes('zone') || q.includes('area') || q.includes('sitio')) {
    return (
      'Documented & mapped puroks of Barangay Matiao include:\n' +
      'Bagong Umaga, Dalisay, Dalisay 1, Dalisay 2, Interco, Mabuhay 2, Mabungahon, Magsasaka, Malinawon, Maliwanag, Mangagawa, Matahimik, Matulungin 2, Pag-asa, Pagkakaisa 1, Pagkakaisa 2, and Pagkakaisa 3.\n' +
      '(You can set your Home Purok in the Profile tab!)'
    )
  }

  if (q.includes('report') || q.includes('how') || q.includes('submit') || q.includes('streetlight') || q.includes('pothole')) {
    return (
      'To report a broken streetlight, clogged canal, or road hazard:\n' +
      '1. Sign in and tap "+ Report Street Issue" (or the floating "+ Report" button on mobile).\n' +
      '2. Fill in the title, Purok, Category, Landmark, and Severity.\n' +
      '3. Optionally attach a Photo and drop a Map Pin (or tap "My GPS"), then hit Submit!'
    )
  }

  if (q.includes('proof') || q.includes('fixed') || q.includes('verify') || q.includes('status') || q.includes('notify')) {
    return (
      'Every report moves through 4 stages: Reported → Verified → Fixing → Fixed.\n' +
      'Before an Admin can mark an issue as Fixed, they must upload a Proof of Fix photo. You will also receive an automatic real-time notification in the Bell icon!'
    )
  }

  if (q.includes('news') || q.includes('announcement') || q.includes('advisory') || q.includes('schedule')) {
    return 'Check the News tab (or the Public Community Board) for official Barangay Matiao maintenance schedules, clean-up drives, and emergency advisories!'
  }

  if (q.includes('hello') || q.includes('hi') || q.includes('hey') || q.includes('kumusta')) {
    return 'Hello neighbor! 👋 I am the Flare Matiao Assistant. Ask me about Barangay Matiao officials, hotline numbers, puroks, or how to report and track street issues!'
  }

  return (
    'I can help with Barangay Matiao info! Try asking about:\n' +
    '• Barangay Matiao officials & Kagawads\n' +
    '• Barangay Hall contact & hotline ((087) 388-4767)\n' +
    '• List of Barangay Matiao puroks\n' +
    '• How to report a streetlight or road hazard\n' +
    '• Proof of Fix & repair status tracking'
  )
}

export default function BarangayChatbot() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hi neighbor! 👋 Ask me anything about Barangay Matiao (officials, hotline, puroks) or how to use Flare.',
    },
  ])
  const bottomRef = useRef(null)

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
      {/* Floating Chat Button (bottom-left on mobile to avoid +Report FAB; bottom-right on desktop) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Barangay Matiao Assistant"
        className="keep-dark-pill fixed bottom-20 left-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-neutral-700 bg-neutral-900 text-amber-300 shadow-2xl shadow-black/50 transition hover:scale-105 md:bottom-6 md:left-auto md:right-6 cursor-pointer"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>

      {/* Chat Drawer */}
      {open && (
        <div className="fixed bottom-36 left-4 right-4 z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-3xl border border-neutral-800 bg-neutral-900 shadow-2xl shadow-black/70 md:bottom-20 md:left-auto md:right-6 md:w-96">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-neutral-800 bg-amber-300 px-4 py-3 text-neutral-950">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <div>
                <p className="text-xs font-extrabold leading-tight">
                  Flare Matiao Assistant
                </p>
                <p className="text-[10px] font-semibold opacity-80">
                  Barangay Info &amp; Help Guide
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 hover:bg-neutral-950/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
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
                      ? 'bg-amber-300 font-semibold text-neutral-950'
                      : 'border border-neutral-800 bg-neutral-950 text-neutral-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {/* Quick Prompt Chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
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
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-neutral-800 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Barangay Matiao..."
              className="flex-1 rounded-full border border-neutral-800 bg-neutral-950 px-4 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
            <button
              type="submit"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-300 text-neutral-950 hover:bg-amber-200 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
