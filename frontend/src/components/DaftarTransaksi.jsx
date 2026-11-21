import { useTransaksi } from '../context/TransaksiContext'
import { jenisTransaksi } from '../utils/jenis'
import { rupiah, gram } from '../utils/format'

const hariIni = (iso) => new Date(iso).toDateString() === new Date().toDateString()
const jam = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

export default function DaftarTransaksi() {
  const { daftar } = useTransaksi()
  const data = daftar.filter((t) => hariIni(t.waktu))

  const jumlah = (masuk) =>
    data.filter((t) => jenisTransaksi[t.jenis]?.masuk === masuk).reduce((a, t) => a + t.total, 0)

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-6">
      <h2 className="text-base font-semibold">Transaksi hari ini</h2>
      <p className="text-sm text-ink-500">
        Masuk {rupiah(jumlah(true))} · Keluar {rupiah(jumlah(false))}
      </p>

      {data.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400">
          Belum ada transaksi hari ini.
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-ink-100">
          {data.map((t) => {
            const { label, ikon: Ikon, masuk } = jenisTransaksi[t.jenis]
            const kas = t.jenis === 'kas_masuk' || t.jenis === 'kas_keluar'
            return (
              <li key={t.id} className="flex items-center gap-3 py-3.5">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold-600">
                  <Ikon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.nama}</p>
                  <p className="text-xs text-ink-400">
                    {label} · {kas ? t.kategoriKas : `${gram(t.berat)} · ${t.kadar}`} · {jam(t.waktu)}
                  </p>
                </div>
                <p className={`text-sm font-semibold ${masuk ? 'text-emerald-700' : 'text-ink-900'}`}>
                  {masuk ? '+' : '−'} {rupiah(t.total)}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}