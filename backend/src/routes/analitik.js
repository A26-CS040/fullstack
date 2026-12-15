import { Router } from 'express'
import { query } from '../db.js'
import { config } from '../config.js'
import { wajibLogin, wajibPeran } from '../middleware/auth.js'
import { ErrorHttp } from '../utils/errors.js'
import { petaTransaksi, petaPengaturan } from '../utils/mapper.js'
import { tanggalValid } from '../utils/tanggal.js'
import { periksaAturan } from '../utils/aturanAnomali.js'

export const rutAnalitik = Router()
// Penanda ini menyangkut perilaku transaksi karyawan, jadi hanya owner yang boleh melihat
rutAnalitik.use(wajibLogin, wajibPeran('owner'))

rutAnalitik.post('/chat', async (req, res) => {
  const question = req.body?.question
  if (typeof question !== 'string' || !question.trim() || question.trim().length > 2000) {
    throw new ErrorHttp(400, 'Pertanyaan harus berupa teks dengan panjang 1 sampai 2000 karakter.')
  }
  try {
    if (!config.ragUrl || !config.ragKey) throw new Error('RAG belum dikonfigurasi')
    const response = await fetch(`${config.ragUrl}/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-Key': config.ragKey },
      body: JSON.stringify({ question: question.trim() }), signal: AbortSignal.timeout(15000), redirect: 'error',
    })
    if (!response.ok) throw new Error('RAG tidak tersedia')
    const data = await response.json()
    if (!data || typeof data.answer !== 'string' || !Array.isArray(data.sources) || !data.sources.every(s => typeof s === 'string')) throw new Error('Respons RAG tidak valid')
    res.json({ answer: data.answer, sources: data.sources })
  } catch {
    throw new ErrorHttp(503, 'Layanan Chatbot RAG sedang tidak tersedia.')
  }
})

// Hanya data yang dibutuhkan model yang dikirim (tanpa nama perhiasan atau nomor surat)
const untukModel = (t) => ({
  id: t.id, jenis: t.jenis, kategori: t.kategori, berat: t.berat, total: t.total, rincian: t.rincian,
})

// Gagal apa pun tidak boleh menjatuhkan laporan: jawabannya cukup "model tidak tersedia"
async function tanyaModel(daftar, pengaturan) {
  const kosong = new Map()
  if (!config.aiUrl) {
    return { tersedia: false, pesan: 'Layanan model belum dikonfigurasi (AI_URL kosong).', hasil: kosong }
  }
  try {
    const res = await fetch(`${config.aiUrl}/analisis/transaksi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(config.aiKey ? { 'X-API-Key': config.aiKey } : {}) },
      body: JSON.stringify({ pengaturan, transaksi: daftar.map(untukModel) }),
      signal: AbortSignal.timeout(4000),
    })
    if (!res.ok) {
      const pesan = res.status === 503 ? 'Model belum dilatih.' : `Layanan model menjawab ${res.status}.`
      return { tersedia: false, pesan, hasil: kosong }
    }
    const data = await res.json()
    return {
      tersedia: true,
      versi: data.versiModel,
      hasil: new Map((data.hasil ?? []).map((h) => [h.id, h])),
    }
  } catch {
    return {
      tersedia: false,
      pesan: 'Layanan model tidak dapat dihubungi. Penanda berbasis aturan tetap berjalan.',
      hasil: kosong,
    }
  }
}

// Prediksi memakai tujuh hari WIB yang sudah selesai, bukan transaksi hari ini.
async function prediksi(req, res) {
  const hari = req.query.hari === undefined ? '1' : req.query.hari
  if (typeof hari !== 'string' || !/^[1-7]$/.test(hari)) throw new ErrorHttp(400, 'hari harus bilangan bulat 1 sampai 7.')

  const [set, data] = await Promise.all([
    query('SELECT * FROM pengaturan WHERE id = 1'),
    query(`WITH batas AS (
      SELECT (now() AT TIME ZONE 'Asia/Jakarta')::date AS hari_ini
    ), harian AS (
      SELECT (waktu AT TIME ZONE 'Asia/Jakarta')::date AS tanggal,
        sum(berat) AS total_berat, sum(total) AS total_pendapatan,
        count(*)::int AS jumlah_transaksi,
        sum(berat) FILTER (WHERE kategori = 'baru') AS berat_baru
      FROM transaksi, batas
      WHERE jenis = 'penjualan'
        AND waktu >= ((hari_ini - 7)::timestamp AT TIME ZONE 'Asia/Jakarta')
        AND waktu < (hari_ini::timestamp AT TIME ZONE 'Asia/Jakarta')
      GROUP BY 1
    )
    SELECT batas.hari_ini::text, (SELECT min((waktu AT TIME ZONE 'Asia/Jakarta')::date)::text FROM transaksi) AS awal_riwayat,
      harian.tanggal::text, harian.total_berat, harian.total_pendapatan, harian.jumlah_transaksi, harian.berat_baru
    FROM batas LEFT JOIN harian ON true`),
  ])
  const rows = data.rows
  const today = rows[0].hari_ini
  const offset = (n) => { const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
  if (!rows[0].awal_riwayat || rows[0].awal_riwayat > offset(-7)) throw new ErrorHttp(503, 'Riwayat transaksi belum mencakup tujuh hari penuh.')
  const byDate = new Map(rows.filter(r => r.tanggal).map(r => [r.tanggal, r]))
  const riwayatHarian = Array.from({ length: 7 }, (_, i) => {
    const tanggal = offset(i - 7), r = byDate.get(tanggal)
    return { tanggal, totalBerat: Number(r?.total_berat || 0), totalPendapatan: Number(r?.total_pendapatan || 0), jumlahTransaksi: Number(r?.jumlah_transaksi || 0) }
  })
  const totalBerat = riwayatHarian.reduce((sum, r) => sum + r.totalBerat, 0)
  if (totalBerat <= 0) throw new ErrorHttp(503, 'Prediksi tidak tersedia: tidak ada penjualan dalam tujuh hari terakhir.')
  const pengaturan = set.rows[0]
  if (!pengaturan || !config.aiUrl || !config.aiKey) throw new ErrorHttp(503, 'Layanan prediksi belum dikonfigurasi.')
  const harga = Number(pengaturan.harga_baru), ongkos = Number(pengaturan.ongkos_bikin_per_gram)
  if (!(harga > 0) || !Number.isFinite(harga) || !Number.isFinite(ongkos) || ongkos < 0) throw new ErrorHttp(503, 'Pengaturan harga atau ongkos tidak valid.')
  const input = {
    tanggalTarget: today, horizonHari: Number(hari), hargaEmasAcuan: harga,
    estimasiOngkosPerGram: ongkos,
    rasioBarangBaru: rows.reduce((sum, r) => sum + Number(r.berat_baru || 0), 0) / totalBerat,
    riwayatHarian,
  }
  try {
    const response = await fetch(`${config.aiUrl}/prediksi/berat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-Key': config.aiKey },
      body: JSON.stringify(input), signal: AbortSignal.timeout(4000), redirect: 'error',
    })
    if (!response.ok) throw new Error('AI unavailable')
    const hasil = await response.json()
    if (!hasil || typeof hasil !== 'object' || Array.isArray(hasil) || !Array.isArray(hasil.prediksi) || !hasil.ringkasanHorizon) throw new Error('Invalid AI response')
    res.json({ ...hasil, info: { tanggalTarget: input.tanggalTarget, horizonHari: input.horizonHari, riwayatHarian, rasioBarangBaru: input.rasioBarangBaru } })
  } catch {
    throw new ErrorHttp(503, 'Layanan prediksi tidak tersedia.')
  }
}
rutAnalitik.get('/prediksi', prediksi)

rutAnalitik.get('/ringkasan', async (req, res) => {
  const today = (await query(`SELECT (now() AT TIME ZONE 'Asia/Jakarta')::date::text AS t`)).rows[0].t
  const tanggal = req.query.tanggal === undefined ? today : req.query.tanggal
  if (typeof tanggal !== 'string' || !tanggalValid(tanggal)) throw new ErrorHttp(400, 'Format tanggal harus YYYY-MM-DD.')
  const [set, sebelum, perJenis, transaksi] = await Promise.all([
    query('SELECT * FROM pengaturan WHERE id = 1'),
    query(`SELECT COALESCE(SUM(CASE WHEN jenis IN ('penjualan','kas_masuk') THEN total ELSE -total END), 0) AS efek
      FROM transaksi WHERE waktu < ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')`, [tanggal]),
    query(`SELECT jenis, kategori, count(*)::int AS jumlah, COALESCE(sum(total), 0) AS total, COALESCE(sum(berat), 0) AS gram
      FROM transaksi WHERE waktu >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')
      AND waktu < (($1::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta') GROUP BY jenis, kategori`, [tanggal]),
    query(`SELECT * FROM transaksi WHERE jenis IN ('penjualan', 'buyback')
      AND waktu >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')
      AND waktu < (($1::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta')`, [tanggal]),
  ])
  const sum = (jenis, field) => perJenis.rows.filter(r => jenis.includes(r.jenis)).reduce((n, r) => n + Number(r[field]), 0)
  const masuk = sum(['penjualan', 'kas_masuk'], 'total')
  const keluar = sum(['buyback', 'kas_keluar'], 'total')
  // ponytail: kategori hanya baru/lama, gunakan jenis perhiasan jika skema menyediakannya.
  const kategori = perJenis.rows.filter(r => r.jenis === 'penjualan' && r.kategori).sort((a, b) => b.jumlah - a.jumlah || a.kategori.localeCompare(b.kategori))[0]?.kategori ?? null
  const anomali = transaksi.rows.filter(r => periksaAturan(petaTransaksi(r), petaPengaturan(set.rows[0])).length > 0).length
  let proyeksi = null
  if (tanggal === today) {
    try {
      let hasil
      await prediksi({ query: { hari: '7' } }, { json: data => { hasil = data } })
      const h = hasil.ringkasanHorizon
      if (Number.isFinite(h.totalPrediksiBerat) && Number.isFinite(h.totalEstimasiOmzet) && Number.isFinite(h.rentangTotalBerat?.min) && Number.isFinite(h.rentangTotalBerat?.max)) {
        proyeksi = { horizonHari: 7, totalPrediksiBerat: h.totalPrediksiBerat, rentangTotalBerat: h.rentangTotalBerat, totalEstimasiOmzet: h.totalEstimasiOmzet }
      }
    } catch { /* Prediksi opsional. */ }
  }
  const input = {
    tanggalLaporan: tanggal,
    rekapKas: { totalPemasukan: masuk, totalPengeluaran: keluar, saldoAkhir: Number(set.rows[0].saldo_awal) + Number(sebelum.rows[0].efek) + masuk - keluar },
    rekapPenjualan: { totalBerat: sum(['penjualan'], 'gram'), totalPendapatan: sum(['penjualan'], 'total'), jumlahTransaksi: sum(['penjualan'], 'jumlah'), kategoriTerlaris: kategori },
    prediksi: proyeksi,
    catatanAnomali: anomali ? `Terdapat ${anomali} transaksi yang melanggar aturan standar.` : null,
  }
  try {
    if (!config.aiUrl) throw new Error('AI_URL belum dikonfigurasi di backend.')
    if (!config.aiKey) throw new Error('AI_API_KEY belum dikonfigurasi di backend.')
    const response = await fetch(`${config.aiUrl}/ringkasan/harian`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-Key': config.aiKey },
      body: JSON.stringify(input), signal: AbortSignal.timeout(12000), redirect: 'error',
    })
    if (!response.ok) throw new Error('AI unavailable')
    res.json(await response.json())
  } catch (error) {
    if (error?.message === 'AI_URL belum dikonfigurasi di backend.' ||
        error?.message === 'AI_API_KEY belum dikonfigurasi di backend.') {
      throw new ErrorHttp(503, error.message)
    }
    throw new ErrorHttp(503, 'Layanan ringkasan AI tidak dapat dihubungi atau tidak merespons.')
  }
})

// Penanda "perlu diperiksa" untuk transaksi penjualan dan buyback pada satu tanggal (WIB)
rutAnalitik.get('/transaksi', async (req, res) => {
  let tanggal = typeof req.query.tanggal === 'string' ? req.query.tanggal : undefined
  if (tanggal === undefined) {
    tanggal = (await query(`SELECT (now() AT TIME ZONE 'Asia/Jakarta')::date::text AS t`)).rows[0].t
  } else if (!tanggalValid(tanggal)) {
    throw new ErrorHttp(400, 'Format tanggal harus YYYY-MM-DD.')
  }

  const [set, trx] = await Promise.all([
    query('SELECT * FROM pengaturan WHERE id = 1'),
    query(
      `SELECT * FROM transaksi
        WHERE jenis IN ('penjualan', 'buyback')
          AND waktu >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')
          AND waktu <  (($1::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta')
        ORDER BY waktu DESC, id`,
      [tanggal],
    ),
  ])

  const pengaturan = petaPengaturan(set.rows[0])
  const daftar = trx.rows.map(petaTransaksi)
  const model = await tanyaModel(daftar, pengaturan)

  const hasil = daftar.map((t) => {
    const aturan = periksaAturan(t, pengaturan)
    const m = model.hasil.get(t.id)
    return {
      transaksiId: t.id,
      jenis: t.jenis,
      nama: t.nama,
      waktu: t.waktu,
      berat: t.berat,
      total: t.total,
      aturan,
      skorModel: m ? m.skor : null,
      anomaliModel: m ? m.anomali : null,
      perluDiperiksa: aturan.length > 0 || m?.anomali === true,
    }
  })

  res.json({
    tanggal,
    model: { tersedia: model.tersedia, versi: model.versi ?? null, pesan: model.pesan ?? null },
    hasil,
    ringkasan: { diperiksa: hasil.length, perluDiperiksa: hasil.filter((h) => h.perluDiperiksa).length },
  })
})