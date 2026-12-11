import { useEffect, useState } from 'react'
import { api } from '../api'

const berat = (n) => `${Number(n).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} gram`
const rupiah = (n) => `Rp${Math.round(Number(n)).toLocaleString('id-ID')}`
const rentang = (r, format) => `${format(r.min)} – ${format(r.max)}`

export function ForecastResult({ data }) {
  const summary = data.ringkasanHorizon
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl border border-[#343944] bg-[#0e1117] p-5">
        <p className="text-sm text-[#c4c7ce]">Total prediksi berat</p>
        <p className="mt-2 text-2xl font-semibold text-white">{berat(summary.totalPrediksiBerat)}</p>
        <p className="mt-3 text-xs leading-relaxed text-[#c4c7ce]">Rentang estimasi<br /><span className="text-sm text-white">{rentang(summary.rentangTotalBerat, berat)}</span></p>
      </div>
      <div className="rounded-xl border border-[#343944] bg-[#0e1117] p-5">
        <p className="text-sm text-[#c4c7ce]">Total estimasi omzet</p>
        <p className="mt-2 text-2xl font-semibold text-white">{rupiah(summary.totalEstimasiOmzet)}</p>
        <p className="mt-3 text-xs leading-relaxed text-[#c4c7ce]">Rentang estimasi<br /><span className="text-sm text-white">{rentang(summary.rentangTotalOmzet, rupiah)}</span></p>
      </div>
    </div>
    <div className="rounded-xl border border-[#343944] bg-[#0e1117] p-4">
      <p className="text-sm leading-relaxed text-[#c4c7ce]">Sumber: {data.sumberPrediksi} · Model: {data.versiModel || '—'} · Margin error: {data.marginErrorGram == null ? '—' : berat(data.marginErrorGram)}</p>
      <p className="mt-2 text-xs leading-relaxed text-amber-200">Prediksi adalah estimasi model, bukan jaminan hasil. Rentang dapat berbeda dari realisasi.</p>
    </div>
    <div className="overflow-hidden rounded-xl border border-[#343944]">
      <div className="border-b border-[#343944] bg-[#0e1117] px-4 py-3"><h4 className="text-sm font-semibold text-white">Rincian prediksi harian</h4></div>
      <div className="overflow-x-auto" role="region" aria-label="Tabel rincian prediksi harian" tabIndex={0}>
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-[#1d212a] text-xs text-[#c4c7ce]"><tr>
            <th scope="col" className="px-4 py-3 font-medium">Tanggal</th><th scope="col" className="px-4 py-3 text-right font-medium">Prediksi berat</th><th scope="col" className="px-4 py-3 text-right font-medium">Rentang berat</th><th scope="col" className="px-4 py-3 text-right font-medium">Estimasi omzet</th><th scope="col" className="px-4 py-3 text-right font-medium">Rentang omzet</th>
          </tr></thead>
          <tbody className="text-[#e4e6eb]">
            {data.prediksi.map((row) => <tr key={row.tanggal} className="border-t border-[#343944] hover:bg-[#1d212a]">
              <td className="whitespace-nowrap px-4 py-3">{row.tanggal}</td><td className="whitespace-nowrap px-4 py-3 text-right">{berat(row.prediksiBerat)}</td><td className="whitespace-nowrap px-4 py-3 text-right text-[#c4c7ce]">{rentang(row.rentangBerat, berat)}</td><td className="whitespace-nowrap px-4 py-3 text-right">{rupiah(row.estimasiOmzet)}</td><td className="whitespace-nowrap px-4 py-3 text-right text-[#c4c7ce]">{rentang(row.rentangOmzet, rupiah)}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </div>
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
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h3 className="text-base font-semibold text-white">Prediksi Penjualan</h3><p className="mt-1 text-sm text-[#c4c7ce]">Perkiraan penjualan berdasarkan horizon yang dipilih.</p></div>
      <label className="flex items-center gap-3 text-sm text-[#c4c7ce]">Horizon prediksi
        <select value={hari} onChange={e => { setResult({ loading: true }); setHari(Number(e.target.value)) }} className="rounded-lg border border-[#343944] bg-[#0e1117] p-2 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200">
          {Array.from({ length: 7 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} hari</option>)}
        </select>
      </label>
    </div>
    <div className="mt-5" aria-live="polite">{result.loading ? <p className="rounded-xl border border-[#343944] bg-[#0e1117] p-4 text-sm text-[#c4c7ce]">Memuat prediksi...</p> : result.error ? <p role="alert" className="rounded-xl border border-rose-900 bg-[#0e1117] p-4 text-sm text-rose-400">{result.error}</p> : <ForecastResult data={result.data} />}</div>
  </section>
}
