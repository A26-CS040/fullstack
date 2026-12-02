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