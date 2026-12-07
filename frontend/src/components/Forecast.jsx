import { useEffect, useState } from 'react'
import { api } from '../api'

const berat = (n) => `${Number(n).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} gram`
const rupiah = (n) => `Rp${Math.round(Number(n)).toLocaleString('id-ID')}`
const rentang = (r, format) => `${format(r.min)} – ${format(r.max)}`

export function ForecastResult({ data }) {
  const summary = data.ringkasanHorizon
  return <div className="space-y-4">
    <p className="text-sm text-[#c4c7ce]">Sumber: {data.sumberPrediksi} · Model: {data.versiModel || '—'} · Margin error: {data.marginErrorGram == null ? '—' : berat(data.marginErrorGram)}</p>
    <p className="text-xs text-amber-200">Prediksi adalah estimasi model, bukan jaminan hasil. Rentang dapat berbeda dari realisasi.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <div>Total prediksi berat: {berat(summary.totalPrediksiBerat)}<br />Rentang: {rentang(summary.rentangTotalBerat, berat)}</div>
      <div>Total estimasi omzet: {rupiah(summary.totalEstimasiOmzet)}<br />Rentang: {rentang(summary.rentangTotalOmzet, rupiah)}</div>
    </div>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Tanggal</th><th>Prediksi berat</th><th>Rentang berat</th><th>Estimasi omzet</th><th>Rentang omzet</th></tr></thead><tbody>
      {data.prediksi.map((row) => <tr key={row.tanggal} className="border-t border-[#343944]"><td className="py-2">{row.tanggal}</td><td>{berat(row.prediksiBerat)}</td><td>{rentang(row.rentangBerat, berat)}</td><td>{rupiah(row.estimasiOmzet)}</td><td>{rentang(row.rentangOmzet, rupiah)}</td></tr>)}
    </tbody></table></div>
  </div>
}

export default function Forecast() {
  const [hari, setHari] = useState(7)
  const [result, setResult] = useState({ loading: true })
  useEffect(() => {
    let active = true
    api.get(`/analitik/prediksi?hari=${hari}`).then(
      data => { if (active) setResult({ data }) },
      error => { if (active) setResult({ error: error.message || 'Gagal memuat prediksi.' }) },
    )
    return () => { active = false }
  }, [hari])
  return <section className="mt-6 rounded-xl border border-[#343944] bg-[#171a21] p-5">
    <h3 className="mb-4 text-base font-semibold text-white">Prediksi Penjualan</h3>
    <label className="text-sm">Horizon prediksi{' '}
      <select value={hari} onChange={e => { setResult({ loading: true }); setHari(Number(e.target.value)) }} className="rounded-lg border border-[#343944] bg-[#0e1117] p-2 text-white">
        {Array.from({ length: 7 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} hari</option>)}
      </select>
    </label>
    <div className="mt-4" aria-live="polite">{result.loading ? 'Memuat prediksi...' : result.error ? <p role="alert" className="text-rose-400">{result.error}</p> : <ForecastResult data={result.data} />}</div>
  </section>
}
