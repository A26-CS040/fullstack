import { Link } from 'react-router-dom'
import { useApiData } from '../hooks/useApiData'
import { hariIniWIB } from '../utils/rekap'

export default function KartuPerluDiperiksa() {
  const { data, galat } = useApiData(`/analitik/transaksi?tanggal=${hariIniWIB()}`)

  let ton = 'netral'
  let judul = 'Memeriksa transaksi hari ini...'
  let isi = ''

  if (galat) {
    ton = 'bahaya'
    judul = 'Penanda transaksi tidak dapat dimuat'
    isi = galat
  } else if (data) {
    const { diperiksa, perluDiperiksa } = data.ringkasan
    if (diperiksa === 0) {
      judul = 'Belum ada penjualan atau buyback hari ini'
      isi = 'Penanda muncul setelah ada transaksi.'
    } else if (perluDiperiksa === 0) {
      ton = 'baik'
      judul = 'Tidak ada transaksi yang perlu diperiksa hari ini'
      isi = `${diperiksa} transaksi sesuai aturan.`
    } else {
      ton = 'bahaya'
      judul = `${perluDiperiksa} transaksi hari ini perlu diperiksa`
      isi = `Dari ${diperiksa} penjualan dan buyback. Alasannya ada di laporan harian.`
    }
  }

  const gaya = {
    netral: 'border-ink-100 bg-white',
    baik: 'border-emerald-200 bg-emerald-50',
    bahaya: 'border-rose-200 bg-rose-50',
  }[ton]

  const titik = {
    netral: 'bg-ink-300',
    baik: 'bg-emerald-600',
    bahaya: 'bg-rose-600',
  }[ton]

  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 rounded-2xl border px-5 py-4 ${gaya}`}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${titik}`} />
        <div>
          <p className="text-sm font-semibold">{judul}</p>
          {isi && <p className="mt-0.5 text-xs text-ink-500">{isi}</p>}
        </div>
      </div>
      <Link
        to="/app/laporan"
        className="shrink-0 text-sm font-medium underline-offset-4 hover:underline"
      >
        Lihat laporan →
      </Link>
    </div>
  )
}