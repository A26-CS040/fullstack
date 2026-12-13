import { useEffect, useState } from 'react'
import { api } from '../api'

export function RingkasanAIContent({ result, children }) {
  if (result.loading) return <p>Memuat ringkasan AI...</p>
  const data = result.data
  if (data?.sumberRingkasan !== 'gemini' || typeof data.ringkasan !== 'string' || !data.ringkasan.trim()) {
    const alasan = data?.pesanKesalahan || result.error?.pesan || 'Layanan Gemini tidak tersedia.'
    return <div>
      <p><strong>Insight otomatis:</strong> {children}</p>
      <p className="mt-2 text-xs text-amber-300">
        <strong>Alasan ringkasan Gemini tidak tampil:</strong> {alasan}
      </p>
    </div>
  }
  return <div>
    <p><strong>Gemini AI:</strong> {data.ringkasan} {data.dariCache && <span>(Cache)</span>}</p>
    <p className="mt-2 text-xs">Tanggal laporan: {data.tanggalLaporan || 'tidak tersedia'}. Ringkasan ini tidak mengikuti filter dashboard.</p>
  </div>
}

export default function RingkasanAI({ owner, children }) {
  const [result, setResult] = useState({ loading: true })
  useEffect(() => {
    if (!owner) return
    let active = true
    api.get('/analitik/ringkasan').then(
      data => { if (active) setResult({ data }) },
      error => { if (active) setResult({ error: true, pesan: error?.message || 'Layanan ringkasan AI tidak tersedia.' }) },
    )
    return () => { active = false }
  }, [owner])
  return <div aria-live="polite"><RingkasanAIContent result={owner ? result : {}}>{children}</RingkasanAIContent></div>
}
