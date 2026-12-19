import { query } from '../db.js'
import { ErrorHttp } from './errors.js'
import { tanggalValid } from './tanggal.js'

const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const tanggalWib = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', dateStyle: 'short' })
const hari = 86_400_000
const balas = (answer, ...sources) => ({ answer, sources })

async function baca(teks, params) {
  try {
    return (await query(teks, params)).rows
  } catch (error) {
    console.error('Kueri chatbot gagal:', error.code || error.name)
    throw new ErrorHttp(503, 'Database sedang tidak dapat diakses. Coba lagi nanti.')
  }
}

function periode(teks, sekarang) {
  const [awal, akhir = awal] = teks.split(/ (?:sampai|hingga) /)
  if (teks === 'hari ini') return [sekarang, sekarang]
  if (teks === 'bulan ini') return [`${sekarang.slice(0, 7)}-01`, sekarang]
  if (teks === 'minggu ini' || teks === 'kemarin') {
    const t = new Date(`${sekarang}T00:00:00Z`)
    const mundur = teks === 'kemarin' ? 1 : (t.getUTCDay() + 6) % 7
    const mulai = new Date(t.getTime() - mundur * hari).toISOString().slice(0, 10)
    return [mulai, teks === 'kemarin' ? mulai : sekarang]
  }
  if (![awal, akhir].every(t => tanggalValid(t) && !t.startsWith('0000'))) return 'Masukkan tanggal yang valid dalam format YYYY-MM-DD.'
  if (awal > akhir) return 'Tanggal akhir tidak boleh sebelum tanggal awal.'
  if (Date.parse(akhir) - Date.parse(awal) >= 366 * hari) return 'Pilih periode paling lama 366 hari.'
  return [awal, akhir]
}

export async function jawabChatbot(pertanyaan) {
  const teks = pertanyaan.toLowerCase().trim().replace(/\s+/g, ' ').replace(/[?.!]+$/, '').trimEnd()
  if (/\b(prediksi|proyeksi|estimasi|prakiraan)\b/.test(teks)) {
    return balas('Prediksi belum tersedia di chat. Gunakan fitur Prediksi yang sudah ada di GoldTrack.')
  }
  if (/^(?:(?:berapa|cek|lihat) )?stok(?: (?:saat ini|sekarang|tersedia|hari ini))?$/.test(teks)) {
    const [stok] = await baca(`SELECT count(*)::text AS jumlah, COALESCE(sum(berat), 0) AS berat
      FROM stok WHERE status = 'tersedia'`)
    return balas(`Stok tersedia saat ini: **${angka.format(BigInt(stok.jumlah))} barang** (${angka.format(stok.berat)} gram).`, 'PostgreSQL — stok berstatus tersedia')
  }

  // ponytail: Cocokkan bentuk pertanyaan lengkap agar filter yang tidak didukung tidak diam-diam diabaikan.
  const cocok = teks.match(/^(?:(?:berapa(?:kah)?|apa(?:kah)?|cek|lihat) )?(?<topik>.+?)(?: (?:pada |untuk |tanggal )?(?<rentang>hari ini|kemarin|minggu ini|bulan ini|\d{4}-\d{2}-\d{2}(?: (?:sampai|hingga) \d{4}-\d{2}-\d{2})?))?$/)
  const { topik = '', rentang } = cocok?.groups ?? {}
  const omzet = /^(?:total )?(?:omzet|pendapatan)(?: penjualan)?$/.test(topik)
  const jumlah = /^(?:total )?jumlah transaksi(?: penjualan)?$/.test(topik)
  const keduanya = /^(?:ringkasan penjualan|(?:total )?omzet dan jumlah transaksi(?: penjualan)?)$/.test(topik)
  const kategori = topik.match(/^kategori(?: apa)?(?: yang)? (?:terlaris|paling banyak terjual)(?: berdasarkan (jumlah transaksi|berat|omzet))?$/)
  if (!omzet && !jumlah && !keduanya && !kategori) {
    if (/\b(omzet|penjualan|stok|kategori|buyback|pendapatan|transaksi)\b/.test(teks)) {
      return balas('Chat belum mendukung rincian atau periode tersebut. Coba “Berapa omzet minggu ini?” atau “Berapa stok saat ini?”')
    }
    return balas('Chat ini hanya menjawab omzet, jumlah transaksi penjualan, kategori terlaris, dan stok saat ini.')
  }
  if (!rentang) return balas('Sebutkan periode: hari ini, kemarin, minggu ini, bulan ini, tanggal YYYY-MM-DD, atau rentang dua tanggal.')
  if (kategori && !kategori[1]) return balas('Kategori terlaris berdasarkan jumlah transaksi, berat, atau omzet? Tulis kembali pertanyaan beserta ukuran dan periodenya.')

  const rentangTanggal = periode(rentang, tanggalWib.format(new Date()))
  if (typeof rentangTanggal === 'string') return balas(rentangTanggal)
  const [awal, akhir] = rentangTanggal
  const label = `${awal === akhir ? awal : `${awal} sampai ${akhir}`} (WIB)`
  const sumber = `PostgreSQL — transaksi penjualan, ${label}`
  const baris = await baca(`SELECT kategori, count(*)::text AS jumlah, sum(total)::text AS omzet, COALESCE(sum(berat), 0) AS berat
    FROM transaksi WHERE jenis = 'penjualan'
      AND waktu >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')
      AND waktu < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta')
    GROUP BY GROUPING SETS ((), (kategori))
    ORDER BY GROUPING(kategori) DESC, kategori`, [awal, akhir])
  const [total, ...perKategori] = baris
  if (total.jumlah === '0') return balas(`Tidak ada transaksi penjualan pada ${label}.`, sumber)

  if (kategori) {
    const ukuran = kategori[1]
    const nilai = r => ukuran === 'berat' ? r.berat : BigInt(ukuran === 'omzet' ? r.omzet : r.jumlah)
    const berlabel = perKategori.filter(r => r.kategori !== null)
    if (berlabel.length === 0) return balas(`Tidak ada transaksi penjualan berkategori pada ${label}.`, sumber)
    const maks = berlabel.map(nilai).reduce((a, b) => a > b ? a : b)
    const pemenang = berlabel.filter(r => nilai(r) === maks).map(r => r.kategori)
    const hasil = ukuran === 'omzet' ? rupiah.format(maks) : `${angka.format(maks)} ${ukuran === 'berat' ? 'gram' : 'transaksi'}`
    return balas(`Kategori terlaris berdasarkan ${ukuran} pada ${label}: **${pemenang.join(' dan ')}** (${pemenang.length > 1 ? 'masing-masing ' : ''}${hasil}).`, sumber)
  }
  const hasil = []
  if (omzet || keduanya) hasil.push(`omzet **${rupiah.format(BigInt(total.omzet))}**`)
  if (jumlah || keduanya) hasil.push(`**${angka.format(BigInt(total.jumlah))} transaksi** penjualan`)
  return balas(`Pada ${label}: ${hasil.join(' dan ')}.`, sumber)
}
