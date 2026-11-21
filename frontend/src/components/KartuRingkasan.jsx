import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { persenPerubahan } from '../utils/format'

export default function KartuRingkasan({
  judul, nilai, keterangan, ikon: Ikon, sekarang, kemarin,
}) {
  const persen = persenPerubahan(sekarang, kemarin)
  const naik = persen >= 0

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-6">
      <div className="flex items-start justify-between">
        <div className="grid size-11 place-items-center rounded-xl bg-gold-50 text-gold-600">
          <Ikon size={20} />
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
            naik ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
          }`}
        >
          {naik ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {Math.abs(persen).toFixed(1)}%
        </span>
      </div>

      <p className="mt-5 text-sm text-ink-500">{judul}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{nilai}</p>
      <p className="mt-1 text-xs text-ink-400">{keterangan} · dibanding kemarin</p>
    </div>
  )
}