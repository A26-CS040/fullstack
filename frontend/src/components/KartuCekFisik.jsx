import { Link } from 'react-router-dom'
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
    ton = 'bahaya'
    judul = 'Status cek fisik tidak dapat dimuat'
    isi = galat
  } else if (data && !terakhir) {
    ton = 'peringatan'
    judul = 'Belum pernah cek fisik'
    isi = 'Hitung perhiasan dan uang di laci, lalu cocokkan dengan buku. Disarankan setiap hari.'
  } else if (terakhir) {
    const tanggal = new Date(terakhir.waktu).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })
    const jam = new Date(terakhir.waktu).toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit',
    })

    if (tanggal !== hariIniWIB()) {
      ton = 'peringatan'
      judul = 'Belum ada cek fisik hari ini'
      isi = `Cek terakhir ${new Date(terakhir.waktu).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long',
      })}: ${terakhir.cocok ? 'cocok' : 'ada selisih'}.`
    } else if (terakhir.cocok) {
      ton = 'baik'
      judul = `Cek fisik hari ini cocok (${jam} WIB)`
      isi = 'Kas dan seluruh perhiasan sesuai dengan buku.'
    } else {
      ton = 'bahaya'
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
    }
  }

  const gaya = {
    netral: 'border-ink-100 bg-white',
    baik: 'border-emerald-200 bg-emerald-50',
    peringatan: 'border-gold-300 bg-gold-50',
    bahaya: 'border-rose-200 bg-rose-50',
  }[ton]

  const titik = {
    netral: 'bg-ink-300',
    baik: 'bg-emerald-600',
    peringatan: 'bg-gold-500',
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
        to="/app/cek-fisik"
        className="shrink-0 text-sm font-medium underline-offset-4 hover:underline"
      >
        Cek fisik sekarang →
      </Link>
    </div>
  )
}