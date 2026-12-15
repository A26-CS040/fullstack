import { useState } from 'react'
import { Bot, LoaderCircle } from 'lucide-react'
import { api } from '../api'

// Request helper exported for dependency-free tests.
// eslint-disable-next-line react-refresh/only-export-components
export async function askChatbot(value, post = api.post) {
  const question = value.trim()
  if (!question || value.length > 2000) return null
  return post('/analitik/chat', { question })
}

// ponytail: Mendukung paragraf, daftar, dan tebal saja; gunakan parser Markdown jika format bertambah.
export function ChatbotAnswer({ text }) {
  const blocks = []
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:([-*])\s+|(\d+)\.\s+)(.*)$/)
    const type = match ? (match[1] ? 'ul' : 'ol') : 'p'
    if (!line.trim()) { blocks.push({ type: 'break', lines: [] }); continue }
    const value = match ? match[3] : line
    const last = blocks[blocks.length - 1]
    if (match && last?.type === type) last.lines.push(value)
    else blocks.push({ type, lines: [value] })
    if (!match) blocks.push({ type: 'break', lines: [] })
  }
  const bold = value => value.split(/(\*\*[^*\n]+\*\*)/g).map((part, i) => part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part)
  return <div className="space-y-3 break-words leading-relaxed">{blocks.map((block, i) => {
    if (block.type === 'break') return null
    if (block.type === 'p') return <p key={i}>{bold(block.lines[0])}</p>
    const List = block.type
    return <List key={i} className={`${block.type === 'ul' ? 'list-disc' : 'list-decimal'} space-y-1 pl-5`}>{block.lines.map((line, j) => <li key={j}>{bold(line)}</li>)}</List>
  })}</div>
}

const prompts = [
  'Bagaimana tren penjualan pada data historis?',
  'Kategori produk apa yang paling banyak terjual?',
  'Bagaimana prediksi pendapatan 1–7 Januari 2027?',
]

export default function ChatbotRAG() {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const submit = async event => {
    event.preventDefault()
    if (loading) return
    if (!question.trim() || question.length > 2000) {
      setError('Pertanyaan wajib diisi dan maksimal 2000 karakter.')
      return
    }
    setError('')
    setResult(null)
    setLoading(true)
    try { setResult(await askChatbot(question)) } catch (err) { setError(err.message || 'Pertanyaan gagal dikirim.') } finally { setLoading(false) }
  }

  return <section className="mt-5 rounded-xl border border-[#343944] bg-[#171a21] p-5 text-[#e8e8e8]" aria-labelledby="chatbot-title">
    <h2 id="chatbot-title" className="text-base font-semibold text-[#D4AF37]">Tanya Data GoldTrack (AI)</h2>
    <p className="mt-2 text-xs text-amber-200">Snapshot data historis 2024–2026 dan prediksi 2027-01-01 hingga 2027-01-07; bukan data terkini.</p>
    <div className="mt-3 flex flex-wrap gap-2" aria-label="Contoh pertanyaan">
      {prompts.map(prompt => <button key={prompt} type="button" onClick={() => setQuestion(prompt)} className="rounded-lg border border-[#343944] px-3 py-2 text-xs text-[#e8e8e8] hover:border-[#D4AF37]">{prompt}</button>)}
    </div>
    <form className="mt-4" onSubmit={submit}>
      <label htmlFor="chatbot-question" className="block text-sm">Pertanyaan</label>
      <textarea id="chatbot-question" value={question} onChange={event => setQuestion(event.target.value)} maxLength={2000} required className="mt-2 w-full rounded-lg border border-[#343944] bg-[#0e1117] p-3 text-sm text-white" />
      <button type="submit" disabled={loading} className="mt-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0e1117]">{loading ? 'Memuat...' : 'Kirim'}</button>
    </form>
    <div aria-live="polite" aria-busy={loading}>
      {loading && <p role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-[#343944] bg-[#0e1117] p-4 text-sm text-[#c4c7ce]"><LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> Menyiapkan jawaban...</p>}
      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-800 bg-rose-950/40 p-4 text-sm text-rose-200">{error}</p>}
      {result && <article className="mt-4 rounded-xl border border-[#4a4023] bg-[#0e1117] p-4 text-sm sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 font-semibold text-[#D4AF37]"><Bot size={19} aria-hidden="true" /> Jawaban AI</h3>
        <ChatbotAnswer text={result.answer} />
        {result.sources?.length > 0 && <details className="mt-5 border-t border-[#343944] pt-3"><summary className="cursor-pointer font-medium text-[#D4AF37]">Sumber Data ({result.sources.length} Konteks)</summary><ul className="mt-3 list-disc space-y-2 break-words pl-5 text-xs leading-relaxed text-[#c4c7ce]">{result.sources.map((source, i) => <li key={i}>{source}</li>)}</ul></details>}
      </article>}
    </div>
  </section>
}
