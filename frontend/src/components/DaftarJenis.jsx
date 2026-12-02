import { Link } from 'react-router-dom'
import { useTransaksi } from '../context/TransaksiContext'
import { jenisTransaksi } from '../utils/jenis'
import { hariIniWIB } from '../utils/rekap'
import { rupiah, gram } from '../utils/format'

const tanggalWIB = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })
const jam = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })

export default function DaftarJenis({ jenis }) {
  const { daftar } = useTransaksi()
  const { label, masuk } = jenisTransaksi[jenis]
  const kas = jenis === 'kas_masuk' || jenis === 'kas_keluar'

  const hari = hariIniWIB()
  const data = daftar.filter((t) => t.jenis === jenis && tanggalWIB(t.waktu) === hari)
  const total = data.reduce((a, t) => a + t.total, 0)

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-6">
      <h2 className="text-base font-semibold">{label} hari ini</h2>
      <p className="text-sm text-ink-500">
        {data.length} transaksi · {rupiah(total)}
      </p>

      {data.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400">
          Belum ada {label.toLowerCase()} hari ini.
        </div>
      ) : (
        <ul className="mt-5 max-h-[28rem] divide-y divide-ink-100 overflow-y-auto">
          {data.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t.nama}</p>
                <p className="text-xs text-ink-400">
                  {kas ? t.kategoriKas : `${gram(t.berat)} · ${t.kadar}`} · {jam(t.waktu)} WIB
                </p>
              </div>
              <p className={`text-sm font-semibold ${masuk ? 'text-emerald-700' : 'text-rose-700'}`}>
                {masuk ? '+' : '−'} {rupiah(t.total)}
              </p>
            </li>
          ))}
        </ul>
      )}

      <Link
        to="/app/riwayat"
        className="mt-4 inline-block text-sm font-medium underline-offset-4 hover:underline"
      >
        Lihat semua di Riwayat →
      </Link>
    </div>
  )
}