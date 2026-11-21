import { Link } from 'react-router-dom'
import { ClipboardCheck } from 'lucide-react'
import { useApiData } from '../hooks/useApiData'
import { hariIniWIB } from '../utils/rekap'
import { rupiah, gram } from '../utils/format'

export default function KartuCekFisik() {
  const { data, galat } = useApiData('/cek-fisik?limit=1')
  const terakhir = data?.[0]

  let ton = 'netral'
  let judul = 'Memuat status cek fisik...'
  let isi = ''

  if (galat) {
    judul = 'Status cek fisik tidak dapat dimuat'
    isi = galat
    ton = 'bahaya'
  } else if (data && !terakhir) {
    judul = 'Belum pernah cek fisik'
    isi = 'Hitung perhiasan dan uang di laci, lalu cocokkan dengan buku. Disarankan setiap hari.'
    ton = 'peringatan'
  } else if (terakhir) {
    const tanggal = new Date(terakhir.waktu).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })
    const jam = new Date(terakhir.waktu).toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit',
    })
    const hariIni = tanggal === hariIniWIB()

    if (!hariIni) {
      judul = 'Belum ada cek fisik hari ini'
      isi = `Cek terakhir ${new Date(terakhir.waktu).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long',
      })}: ${terakhir.cocok ? 'cocok' : 'ada selisih'}.`
      ton = 'peringatan'
    } else if (terakhir.cocok) {
      judul = `Cek fisik hari ini cocok (${jam} WIB)`
      isi = 'Kas dan seluruh perhiasan sesuai dengan buku.'
      ton = 'baik'
    } else {
      judul = `Cek fisik hari ini: ada selisih (${jam} WIB)`
      const bagian = []
      if (terakhir.selisihKas !== 0) {
        bagian.push(
          `kas ${terakhir.selisihKas > 0 ? 'lebih' : 'kurang'} ${rupiah(Math.abs(terakhir.selisihKas))}`,
        )
      }
      if (terakhir.hilangItem > 0) {
        bagian.push(`${terakhir.hilangItem} perhiasan tidak ditemukan (${gram(terakhir.hilangGram)})`)
      }
      isi = bagian.join('; ')
      ton = 'bahaya'
    }
  }

  const gaya = {
    netral: 'border-ink-100 bg-white',
    baik: 'border-emerald-200 bg-emerald-50',
    peringatan: 'border-gold-300 bg-gold-50',
    bahaya: 'border-rose-200 bg-rose-50',
  }[ton]

  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${gaya}`}>
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-gold-600">
          <ClipboardCheck size={20} />
        </div>
        <div>
          <p className="font-semibold">{judul}</p>
          {isi && <p className="mt-0.5 text-sm text-ink-500">{isi}</p>}
        </div>
      </div>
      <Link
        to="/app/cek-fisik"
        className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-medium text-gold-300 transition hover:bg-ink-700"
      >
        Cek fisik sekarang
      </Link>
    </div>
  )
}