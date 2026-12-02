import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import { useApiData } from '../hooks/useApiData'
import { rupiah, gram } from '../utils/format'

const namaJenis = { penjualan: 'Penjualan', buyback: 'Buyback' }

const jam = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit',
  })

const skor = (n) => n.toFixed(2).replace('.', ',')

export default function PanelPerluDiperiksa({ tanggal }) {
  const { data, galat, memuat } = useApiData(`/analitik/transaksi?tanggal=${tanggal}`)

  if (!data) {
    return (
      <div
        className={`rounded-2xl border p-6 text-sm ${
          galat ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-ink-100 bg-white text-ink-400'
        }`}
      >
        {galat || 'Memeriksa transaksi...'}
      </div>
    )
  }

  const { model, hasil, ringkasan } = data
  const perlu = hasil.filter((h) => h.perluDiperiksa)

  return (
    <div className={`rounded-2xl border border-ink-100 bg-white p-6 transition ${memuat ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Perlu diperiksa</h3>
          <p className="mt-1 text-sm text-ink-500">
            Penjualan dan buyback yang menyimpang dari harga atau potongan standar, atau berpola tidak
            biasa. Penanda ini bukan bukti kesalahan, hanya bahan untuk dicek.
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            ringkasan.perluDiperiksa > 0 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {ringkasan.perluDiperiksa} dari {ringkasan.diperiksa} transaksi
        </span>
      </div>

      {galat && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{galat}</p>}

      {/* Status model */}
      {model.tersedia ? (
        <p className="mt-4 text-xs text-ink-400">Penanda aturan dan model aktif ({model.versi}).</p>
      ) : (
        <p className="mt-4 flex gap-2 rounded-xl bg-gold-50 p-3 text-xs text-gold-700">
          <Info size={14} className="mt-0.5 shrink-0" />
          Penanda model sedang tidak aktif: {model.pesan} Penanda berbasis aturan tetap berjalan.
        </p>
      )}

      {hasil.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-ink-200 py-8 text-center text-sm text-ink-400">
          Tidak ada penjualan atau buyback pada tanggal ini.
        </div>
      ) : perlu.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={16} className="shrink-0" />
          Tidak ada yang perlu diperiksa. {ringkasan.diperiksa} transaksi sesuai aturan.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {perlu.map((h) => (
            <li key={h.transaksiId} className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-600" />
                  <div>
                    <p className="text-sm font-semibold">{h.nama}</p>
                    <p className="text-xs text-ink-500">
                      {namaJenis[h.jenis]} · {gram(h.berat)} · {jam(h.waktu)} WIB
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold">{rupiah(h.total)}</p>
              </div>

              <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-rose-700">
                {h.aturan.map((a) => (
                  <li key={a.kode}>{a.pesan}</li>
                ))}
                {h.anomaliModel && (
                  <li>
                    {h.aturan.length === 0
                      ? 'Tidak ada aturan yang dilanggar, tetapi pola transaksi ini tidak biasa menurut model'
                      : 'Model juga menilai pola transaksi ini tidak biasa'}{' '}
                    (skor {skor(h.skorModel)}).
                  </li>
                )}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}