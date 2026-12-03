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
import { bacaForm, simpanFoto, hapusFoto } from '../utils/unggah.js'

export const rutTransaksi = Router()
rutTransaksi.use(wajibLogin)

const JENIS = ['penjualan', 'buyback', 'kas_masuk', 'kas_keluar']
const METODE = ['tunai']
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

function periksaPembayaran(p, b) {
  return {
    metodePembayaran: p.pilihan(b.metodePembayaran ?? 'tunai', 'metodePembayaran', METODE, 'Metode pembayaran tidak valid.'),
    uangDiterima: p.uangAtauNull(b.uangDiterima, 'uangDiterima', 'Uang diterima tidak boleh minus.', { min: 0 }),
  }
}

function periksaUang(metodePembayaran, uangDiterima, total) {
  if (uangDiterima !== null && uangDiterima < total) {
    throw new ErrorHttp(400, 'Data tidak valid.', { uangDiterima: 'Uang diterima kurang dari total pembayaran.' })
  }
}

function rincianAkhir(rincian, totalHitung, totalAkhir) {
  return totalAkhir === totalHitung ? rincian : { ...rincian, totalHitung, totalAkhir }
}

// Item sudah dikunci FOR UPDATE. Rumus selalu memakai data stok dan pengaturan server.
async function buatPenjualan(db, req, item, masukan, set) {
  const { harga, ongkos, noSurat, totalAkhir, metodePembayaran, uangDiterima } = masukan
  const barangBaru = item.kategori === 'baru'
  const hargaPakai = harga ?? (barangBaru ? set.harga_baru : set.harga_lama)
  const ongkosPakai = barangBaru ? (ongkos ?? set.ongkos_bikin_per_gram) : 0
  const h = hitungPenjualan({ berat: item.berat, harga: hargaPakai, ongkos: ongkosPakai, barangBaru })
  const total = totalAkhir ?? h.total
  const id = randomUUID()

  const trx = (
    await db.query(
      `INSERT INTO transaksi
         (id, jenis, nama, kategori, berat, kadar, no_surat, total, rincian, stok_id, kode_stok, dibuat_oleh, metode_pembayaran, uang_diterima)
       VALUES ($1, 'penjualan', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [
        id, item.nama, item.kategori, item.berat, item.kadar, noSurat || null, total,
        rincianAkhir({ harga: hargaPakai, ongkos: ongkosPakai, nilaiEmas: h.nilaiEmas, totalOngkos: h.totalOngkos }, h.total, total),
        item.id, item.kode, req.user.id, metodePembayaran, uangDiterima,
      ],
    )
  ).rows[0]

  await db.query(
    `UPDATE stok SET status = 'terjual', waktu_keluar = now(), transaksi_id = $1 WHERE id = $2`,
    [id, item.id],
  )
  await catatLog(
    db, req.user.nama, 'Penjualan',
    `${item.nama} (${item.kode}), ${item.berat} g, senilai ${rupiah(total)}${total === h.total ? '' : ` (hitungan awal ${rupiah(h.total)})`}`,
  )
  return trx
}

// ---------- Penjualan ----------
rutTransaksi.post('/penjualan', async (req, res) => {
  const b = req.body ?? {}
  const p = new Pemeriksa()
  const stokId = p.uuid(b.stokId, 'stokId', 'Pilih perhiasan dari stok.')
  const masukan = {
    stokId,
    harga: p.uangAtauNull(b.harga, 'harga', 'Harga per gram harus lebih dari 0.'),
    ongkos: p.uangAtauNull(b.ongkos, 'ongkos', 'Ongkos tidak boleh minus.', { min: 0 }),
    noSurat: p.teks(b.noSurat, 'noSurat', '', { wajib: false, maks: 50 }),
    totalAkhir: p.uangAtauNull(b.totalAkhir, 'totalAkhir', 'Harga akhir harus lebih dari 0.'),
    ...periksaPembayaran(p, b),
  }
  p.selesai()

  const hasil = await transaksiDb(async (db) => {
    // Baris stok dikunci: dua penjualan bersamaan untuk item yang sama tidak mungkin keduanya lolos
    const item = (await db.query('SELECT * FROM stok WHERE id = $1 FOR UPDATE', [stokId])).rows[0]
    if (!item) throw new ErrorHttp(404, 'Perhiasan tidak ditemukan di stok.')
    if (item.status !== 'tersedia') throw new ErrorHttp(409, 'Perhiasan ini sudah terjual.')
    const set = (await db.query('SELECT * FROM pengaturan WHERE id = 1')).rows[0]
    const barangBaru = item.kategori === 'baru'
    const h = hitungPenjualan({
      berat: item.berat,
      harga: masukan.harga ?? (barangBaru ? set.harga_baru : set.harga_lama),
      ongkos: barangBaru ? (masukan.ongkos ?? set.ongkos_bikin_per_gram) : 0,
      barangBaru,
    })
    periksaUang(masukan.metodePembayaran, masukan.uangDiterima, masukan.totalAkhir ?? h.total)
    return buatPenjualan(db, req, item, masukan, set)
  })

  res.status(201).json(petaTransaksi(hasil))
})

rutTransaksi.post('/penjualan-batch', async (req, res) => {
  const b = req.body ?? {}
  const p = new Pemeriksa()
  if (!Array.isArray(b.items) || b.items.length === 0 || b.items.length > 100) p.salah('items', 'Keranjang harus berisi 1 sampai 100 perhiasan.')
  const ids = []
  const items = (Array.isArray(b.items) ? b.items.slice(0, 100) : []).map((item, i) => {
    const stokId = p.uuid(item?.stokId, `items.${i}.stokId`, 'Pilih perhiasan dari stok.')
    if (stokId && ids.includes(stokId)) p.salah(`items.${i}.stokId`, 'Perhiasan tidak boleh dimasukkan dua kali.')
    ids.push(stokId)
    return {
      stokId,
      totalAkhir: p.uangAtauNull(item?.totalAkhir, `items.${i}.totalAkhir`, 'Harga akhir harus lebih dari 0.'),
    }
  })
  const pembayaran = periksaPembayaran(p, b)
  const noSurat = p.teks(b.noSurat, 'noSurat', '', { wajib: false, maks: 50 })
  p.selesai()

  const hasil = await transaksiDb(async (db) => {
    // Satu penguncian terurut menjaga seluruh keranjang dan mencegah urutan kunci terbalik.
    const terkunci = (await db.query('SELECT * FROM stok WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE', [ids])).rows
    const peta = new Map(terkunci.map((item) => [item.id, item]))
    for (const item of items) {
      const stok = peta.get(item.stokId)
      if (!stok) throw new ErrorHttp(404, 'Perhiasan tidak ditemukan di stok.')
      if (stok.status !== 'tersedia') throw new ErrorHttp(409, `${stok.nama} sudah terjual atau tidak tersedia.`)
    }
    const set = (await db.query('SELECT * FROM pengaturan WHERE id = 1')).rows[0]
    const siap = items.map((item) => {
      const stok = peta.get(item.stokId)
      const harga = stok.kategori === 'baru' ? set.harga_baru : set.harga_lama
      const ongkos = stok.kategori === 'baru' ? set.ongkos_bikin_per_gram : 0
      const h = hitungPenjualan({ berat: stok.berat, harga, ongkos, barangBaru: stok.kategori === 'baru' })
      return { ...item, ...pembayaran, harga: null, ongkos: null, noSurat, totalHitung: h.total }
    })
    const total = siap.reduce((jumlah, item) => jumlah + (item.totalAkhir ?? item.totalHitung), 0)
    periksaUang(pembayaran.metodePembayaran, pembayaran.uangDiterima, total)
    const hasil = []
    for (const item of siap) hasil.push(await buatPenjualan(db, req, peta.get(item.stokId), item, set))
    return hasil
  })

  res.status(201).json(hasil.map(petaTransaksi))
})

// ---------- Buyback ----------
rutTransaksi.post('/buyback', async (req, res) => {
  const { body: b, foto } = await bacaForm(req)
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
  const totalAkhir = p.uangAtauNull(b.totalAkhir, 'totalAkhir', 'Nilai akhir harus lebih dari 0.')
  const noSurat = p.teks(b.noSurat, 'noSurat', '', { wajib: false, maks: 50 })
  const catatan = p.teks(b.catatan, 'catatan', '', { wajib: false, maks: 200 })
  const metodePembayaran = p.pilihan(b.metodePembayaran ?? 'tunai', 'metodePembayaran', METODE, 'Metode pembayaran tidak valid.')
  p.selesai()

  const h = hitungBuyback({ beratTimbang, hargaLama, potonganPerGram, potonganTambahan })
  const total = totalAkhir ?? h.total
  if (!(total > 0)) {
    throw new ErrorHttp(400, 'Data tidak valid.', {
      potonganTambahan: 'Total buyback jadi nol atau minus. Periksa potongannya.',
    })
  }

  const fotoNama = await simpanFoto(foto)
  try {
    const hasil = await transaksiDb(async (db) => {
      const id = randomUUID()

      // Emas hasil buyback langsung masuk stok sebagai barang lama
      const item = (
        await db.query(
          `INSERT INTO stok (nama, kategori, berat, kadar, sumber, transaksi_id, foto_nama)
           VALUES ($1, 'lama', $2, $3, 'buyback', $4, $5) RETURNING id, kode`,
          [nama, beratTimbang, kadar, id, fotoNama],
        )
      ).rows[0]

        const trx = (
          await db.query(
            `INSERT INTO transaksi
               (id, jenis, nama, kategori, berat, kadar, no_surat, total, rincian, stok_id, kode_stok, dibuat_oleh, metode_pembayaran)
                            VALUES ($1, 'buyback', $2, 'lama', $3, $4, $5, $6, $7, $8, $9, $10, $11)
             RETURNING *`,
            [
              id, nama, beratTimbang, kadar, noSurat || null, total,
              rincianAkhir({
                beratSurat, hargaLama, potonganPerGram,
                potonganStandar: h.potonganStandar, potonganTambahan, kondisi, catatan,
              }, h.total, total),
              item.id, item.kode, req.user.id, metodePembayaran,
            ],
          )
        ).rows[0]

        await catatLog(db, req.user.nama, 'Buyback', `${nama}, ${beratTimbang} g, dibayar ${rupiah(total)}${total === h.total ? '' : ` (hitungan awal ${rupiah(h.total)})`}`)
        return trx
      })

      res.status(201).json(petaTransaksi(hasil))
  } catch (err) {
    await hapusFoto(fotoNama)
    throw err
  }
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