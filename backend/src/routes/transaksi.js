import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { query, transaksiDb } from '../db.js'
import { wajibLogin } from '../middleware/auth.js'
import { ErrorHttp } from '../utils/errors.js'
import { Pemeriksa } from '../utils/validasiForm.js'
import { hitungPenjualan, hitungBuyback } from '../utils/hitung.js'
import { petaTransaksi } from '../utils/mapper.js'
import { tanggalValid } from '../utils/tanggal.js'
import { catatLog } from '../utils/log.js'
import { rupiah } from '../utils/format.js'
import { KADAR, KONDISI, KATEGORI_KAS_MASUK, KATEGORI_KAS_KELUAR } from '../utils/konstanta.js'

export const rutTransaksi = Router()
rutTransaksi.use(wajibLogin)

const JENIS = ['penjualan', 'buyback', 'kas_masuk', 'kas_keluar']
const teksQuery = (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined)

// ---------- Daftar transaksi (dengan filter) ----------
rutTransaksi.get('/', async (req, res) => {
  const jenis = teksQuery(req.query.jenis)
  const dari = teksQuery(req.query.dari)
  const sampai = teksQuery(req.query.sampai)
  const q = teksQuery(req.query.q)

  const kondisi = []
  const params = []
  const param = (nilai) => {
    params.push(nilai)
    return `$${params.length}`
  }

  if (jenis) {
    if (!JENIS.includes(jenis)) throw new ErrorHttp(400, 'Jenis transaksi tidak valid.')
    kondisi.push(`jenis = ${param(jenis)}`)
  }
  if (dari) {
    if (!tanggalValid(dari)) throw new ErrorHttp(400, 'Format tanggal "dari" harus YYYY-MM-DD.')
    kondisi.push(`waktu >= (${param(dari)}::date::timestamp AT TIME ZONE 'Asia/Jakarta')`)
  }
  if (sampai) {
    if (!tanggalValid(sampai)) throw new ErrorHttp(400, 'Format tanggal "sampai" harus YYYY-MM-DD.')
    kondisi.push(`waktu < ((${param(sampai)}::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta')`)
  }
  if (q) {
    kondisi.push(
      `strpos(lower(concat_ws(' ', nama, kode_stok, no_surat, catatan, kategori_kas, rincian->>'catatan')), lower(${param(q)})) > 0`,
    )
  }

  const batas = Math.min(Math.max(Number.parseInt(String(req.query.limit), 10) || 1000, 1), 5000)
  const where = kondisi.length ? `WHERE ${kondisi.join(' AND ')}` : ''
  const { rows } = await query(
    `SELECT * FROM transaksi ${where} ORDER BY waktu DESC, id LIMIT ${batas}`,
    params,
  )
  res.json(rows.map(petaTransaksi))
})

// ---------- Penjualan ----------
rutTransaksi.post('/penjualan', async (req, res) => {
  const b = req.body ?? {}
  const p = new Pemeriksa()
  const stokId = p.uuid(b.stokId, 'stokId', 'Pilih perhiasan dari stok.')
  const harga = p.uangAtauNull(b.harga, 'harga', 'Harga per gram harus lebih dari 0.')
  const ongkos = p.uangAtauNull(b.ongkos, 'ongkos', 'Ongkos tidak boleh minus.', { min: 0 })
  const noSurat = p.teks(b.noSurat, 'noSurat', '', { wajib: false, maks: 50 })
  p.selesai()

  const hasil = await transaksiDb(async (db) => {
    // Baris stok dikunci: dua penjualan bersamaan untuk item yang sama tidak mungkin keduanya lolos
    const item = (await db.query('SELECT * FROM stok WHERE id = $1 FOR UPDATE', [stokId])).rows[0]
    if (!item) throw new ErrorHttp(404, 'Perhiasan tidak ditemukan di stok.')
    if (item.status !== 'tersedia') throw new ErrorHttp(409, 'Perhiasan ini sudah terjual.')

    const set = (await db.query('SELECT * FROM pengaturan WHERE id = 1')).rows[0]
    const barangBaru = item.kategori === 'baru'
    const hargaPakai = harga ?? (barangBaru ? set.harga_baru : set.harga_lama)
    const ongkosPakai = barangBaru ? (ongkos ?? set.ongkos_bikin_per_gram) : 0

    const h = hitungPenjualan({ berat: item.berat, harga: hargaPakai, ongkos: ongkosPakai, barangBaru })
    const id = randomUUID()

    const trx = (
      await db.query(
        `INSERT INTO transaksi
           (id, jenis, nama, kategori, berat, kadar, no_surat, total, rincian, stok_id, kode_stok, dibuat_oleh)
         VALUES ($1, 'penjualan', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          id, item.nama, item.kategori, item.berat, item.kadar, noSurat || null, h.total,
          { harga: hargaPakai, ongkos: ongkosPakai, nilaiEmas: h.nilaiEmas, totalOngkos: h.totalOngkos },
          item.id, item.kode, req.user.id,
        ],
      )
    ).rows[0]

    await db.query(
      `UPDATE stok SET status = 'terjual', waktu_keluar = now(), transaksi_id = $1 WHERE id = $2`,
      [id, item.id],
    )
    await catatLog(
      db, req.user.nama, 'Penjualan',
      `${item.nama} (${item.kode}), ${item.berat} g, senilai ${rupiah(h.total)}`,
    )
    return trx
  })

  res.status(201).json(petaTransaksi(hasil))
})

// ---------- Buyback ----------
rutTransaksi.post('/buyback', async (req, res) => {
  const b = req.body ?? {}
  const p = new Pemeriksa()
  const nama = p.teks(b.nama, 'nama', 'Nama perhiasan wajib diisi.')
  const beratTimbang = p.berat(b.beratTimbang, 'beratTimbang', 'Berat timbang harus lebih dari 0 gram.')
  const beratSurat = p.berat(b.beratSurat, 'beratSurat', 'Berat surat emas tidak valid.', { opsional: true })
  const kadar = p.pilihan(b.kadar, 'kadar', KADAR, 'Kadar tidak valid.')
  const kondisi = p.pilihan(b.kondisi ?? 'baik', 'kondisi', KONDISI, 'Kondisi emas tidak valid.')
  const hargaLama = p.uang(b.hargaLama, 'hargaLama', 'Harga per gram harus lebih dari 0.')
  const potonganPerGram = p.uang(b.potonganPerGram, 'potonganPerGram', 'Potongan tidak boleh minus.', { min: 0 })
  const potonganTambahan = p.uang(b.potonganTambahan, 'potonganTambahan', 'Potongan tidak boleh minus.', {
    min: 0,
    opsional: true,
  })
  const noSurat = p.teks(b.noSurat, 'noSurat', '', { wajib: false, maks: 50 })
  const catatan = p.teks(b.catatan, 'catatan', '', { wajib: false, maks: 200 })
  p.selesai()

  const h = hitungBuyback({ beratTimbang, hargaLama, potonganPerGram, potonganTambahan })
  if (!(h.total > 0)) {
    throw new ErrorHttp(400, 'Data tidak valid.', {
      potonganTambahan: 'Total buyback jadi nol atau minus. Periksa potongannya.',
    })
  }

  const hasil = await transaksiDb(async (db) => {
    const id = randomUUID()

    // Emas hasil buyback langsung masuk stok sebagai barang lama
    const item = (
      await db.query(
        `INSERT INTO stok (nama, kategori, berat, kadar, sumber, transaksi_id)
         VALUES ($1, 'lama', $2, $3, 'buyback', $4) RETURNING id, kode`,
        [nama, beratTimbang, kadar, id],
      )
    ).rows[0]

    const trx = (
      await db.query(
        `INSERT INTO transaksi
           (id, jenis, nama, kategori, berat, kadar, no_surat, total, rincian, stok_id, kode_stok, dibuat_oleh)
         VALUES ($1, 'buyback', $2, 'lama', $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          id, nama, beratTimbang, kadar, noSurat || null, h.total,
          {
            beratSurat, hargaLama, potonganPerGram,
            potonganStandar: h.potonganStandar, potonganTambahan, kondisi, catatan,
          },
          item.id, item.kode, req.user.id,
        ],
      )
    ).rows[0]

    await catatLog(db, req.user.nama, 'Buyback', `${nama}, ${beratTimbang} g, dibayar ${rupiah(h.total)}`)
    return trx
  })

  res.status(201).json(petaTransaksi(hasil))
})

// ---------- Kas masuk dan kas keluar ----------
rutTransaksi.post('/kas', async (req, res) => {
  const b = req.body ?? {}
  const p = new Pemeriksa()
  const jenis = p.pilihan(b.jenis, 'jenis', ['kas_masuk', 'kas_keluar'], 'Jenis kas tidak valid.')
  const daftarKategori = jenis === 'kas_masuk' ? KATEGORI_KAS_MASUK : KATEGORI_KAS_KELUAR
  const kategoriKas = p.pilihan(b.kategoriKas, 'kategoriKas', daftarKategori, 'Kategori tidak valid.')
  const nama = p.teks(b.nama, 'nama', 'Keterangan wajib diisi.')
  const total = p.uang(b.total, 'total', 'Nominal harus lebih dari 0.')
  const catatan = p.teks(b.catatan, 'catatan', '', { wajib: false, maks: 200 })
  p.selesai()

  const hasil = await transaksiDb(async (db) => {
    const trx = (
      await db.query(
        `INSERT INTO transaksi (jenis, nama, kategori_kas, catatan, total, dibuat_oleh)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [jenis, nama, kategoriKas, catatan || null, total, req.user.id],
      )
    ).rows[0]

    await catatLog(
      db, req.user.nama,
      jenis === 'kas_masuk' ? 'Kas masuk' : 'Kas keluar',
      `${kategoriKas}: ${nama}, ${rupiah(total)}`,
    )
    return trx
  })

  res.status(201).json(petaTransaksi(hasil))
})