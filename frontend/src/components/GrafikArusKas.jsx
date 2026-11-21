import { useState } from 'react'
import {
  ResponsiveContainer, ComposedChart, Bar, Line,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'
import { useApiData } from '../hooks/useApiData'
import { useTema } from '../context/TemaContext'
import { labelTanggal } from '../utils/rekap'
import { rupiah } from '../utils/format'

// Warna ditulis hex karena grafik berupa SVG
const WARNA = {
  terang: {
    masuk: '#c9a227', keluar: '#17171a', bersih: '#8c6d14',
    grid: '#ecece9', teks: '#8a8a84', titik: '#ffffff', kursor: 'rgba(201,162,39,0.08)',
  },
  gelap: {
    masuk: '#d4af37', keluar: '#cfcfca', bersih: '#f5e3a1',
    grid: '#2a2a2f', teks: '#8a8a84', titik: '#151517', kursor: 'rgba(212,175,55,0.12)',
  },
}

const namaSeri = { masuk: 'Uang masuk', keluar: 'Uang keluar', bersih: 'Selisih bersih' }

function TooltipKustom({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-ink-100 bg-white p-3 text-sm shadow-lg">
      <p className="mb-2 font-semibold">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-ink-500">
            <span className="size-2.5 rounded-full" style={{ background: p.color }} />
            {namaSeri[p.dataKey]}
          </span>
          <span className="font-medium">{rupiah(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

function Legenda({ warna, teks }) {
  return (
    <span className="flex items-center gap-2 text-xs text-ink-500">
      <span className="size-2.5 rounded-full" style={{ background: warna }} />
      {teks}
    </span>
  )
}

export default function GrafikArusKas() {
  const [hari, setHari] = useState(14)
  const { gelap } = useTema()
  const w = WARNA[gelap ? 'gelap' : 'terang']
  const { data: arus, galat } = useApiData(`/rekap/arus-kas?hari=${hari}`)

  const data = (arus ?? []).map((d) => ({
    ...d,
    label: labelTanggal(d.tanggal, { day: 'numeric', month: 'short' }),
  }))
  const totalMasuk = data.reduce((a, d) => a + d.masuk, 0)
  const totalKeluar = data.reduce((a, d) => a + d.keluar, 0)

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Arus kas harian</h2>
          <p className="text-sm text-ink-500">
            Masuk {rupiah(totalMasuk)} · Keluar {rupiah(totalKeluar)} ({hari} hari terakhir)
          </p>
        </div>

        <div className="flex rounded-xl bg-ink-50 p-1">
          {[7, 14].map((n) => (
            <button
              key={n}
              onClick={() => setHari(n)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                hari === n ? 'bg-ink-900 text-gold-300' : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              {n} hari
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-5">
        <Legenda warna={w.masuk} teks="Uang masuk" />
        <Legenda warna={w.keluar} teks="Uang keluar" />
        <Legenda warna={w.bersih} teks="Selisih bersih" />
      </div>

      <div className="mt-4 h-72">
        {galat ? (
          <p className="grid h-full place-items-center rounded-xl bg-rose-50 text-sm text-rose-700">{galat}</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={w.grid} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fill: w.teks, fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={52}
                tick={{ fill: w.teks, fontSize: 12 }}
                tickFormatter={(v) => `${v / 1_000_000} jt`}
              />
              <Tooltip content={<TooltipKustom />} cursor={{ fill: w.kursor }} />
              <Bar dataKey="masuk" fill={w.masuk} radius={[6, 6, 0, 0]} barSize={14} />
              <Bar dataKey="keluar" fill={w.keluar} radius={[6, 6, 0, 0]} barSize={14} />
              <Line
                type="monotone"
                dataKey="bersih"
                stroke={w.bersih}
                strokeWidth={2.5}
                dot={{ r: 3, fill: w.titik, stroke: w.bersih, strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}