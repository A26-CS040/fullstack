import { Router } from 'express'
import { query, transaksiDb } from '../db.js'
import { wajibLogin } from '../middleware/auth.js'
import { ErrorHttp } from '../utils/errors.js'
import { Pemeriksa } from '../utils/validasiForm.js'
import { petaStok } from '../utils/mapper.js'
import { catatLog } from '../utils/log.js'
import { rupiah } from '../utils/format.js'

export const rutCekFisik = Router()
rutCekFisik.use(wajibLogin)

const MAKS_ITEM = 5000
const centi = (n) => Math.round(Number(n) * 100)
const jumlahGram = (arr) => arr.reduce((a, s) => a + centi(s.berat), 0) / 100

const petaCekFisik = (r) => {
  const hilang = r.hilang ?? []
  return {
    id: r.id,
    waktu: r.waktu,
    oleh: r.nama_pembuat,
    kasSistem: r.kas_sistem,
    kasFisik: r.kas_fisik,
    selisihKas: r.selisih_kas,
    stokSistem: { item: r.stok_sistem_item, gram: r.stok_sistem_gram },
    stokFisik: { item: r.stok_fisik_item, gram: r.stok_fisik_gram },
    hilang,
    hilangItem: hilang.length,
    hilangGram: jumlahGram(hilang),
    cocok: r.selisih_kas === 0 && hilang.length === 0,
    catatan: r.catatan,
  }
}

// Daftar ID (UUID) dari klien. Kesalahan dicatat di pemeriksa.
function daftarId(p, nilai, kunci) {
  if (!Array.isArray(nilai) || nilai.length > MAKS_ITEM) {
    p.salah(kunci, 'Daftar tidak valid.')
    return []
  }
  const hasil = []
  for (const x of nilai) {
    const id = p.uuid(x, kunci, 'Daftar berisi ID yang tidak valid.')
    if (id) hasil.push(id.toLowerCase())
  }
  return hasil
}

// Saldo kas dan stok tersedia saat ini menurut sistem. Hanya tunai masuk uang laci.
const SQL_EFEK_TUNAI = `CASE WHEN jenis IN ('penjualan','kas_masuk') THEN total ELSE -total END`

async function keadaanSekarang(db) {
  const saldo = (
    await db.query(
      `SELECT (SELECT saldo_awal FROM pengaturan WHERE id = 1)
            + COALESCE((SELECT SUM(${SQL_EFEK_TUNAI})
                          FROM transaksi), 0) AS saldo`,
    )
  ).rows[0].saldo
  const stok = (await db.query(`SELECT * FROM stok WHERE status = 'tersedia' ORDER BY kode`)).rows
  return { saldo, stok }
}

// Data untuk form: saldo kas dan perhiasan yang menurut sistem seharusnya ada
rutCekFisik.get('/siap', async (req, res) => {
  const { saldo, stok } = await transaksiDb(async (db) => {
    await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
    return keadaanSekarang(db)
  })
  res.json({ saldoSistem: saldo, stok: stok.map(petaStok) })
})

// Riwayat cek fisik
rutCekFisik.get('/', async (req, res) => {
  const batas = Math.min(Math.max(Number.parseInt(String(req.query.limit), 10) || 100, 1), 500)
  const { rows } = await query('SELECT * FROM cek_fisik ORDER BY waktu DESC, id LIMIT $1', [batas])
  res.json(rows.map(petaCekFisik))
})

// Simpan hasil cek fisik. Tidak mengubah stok maupun saldo; hanya mencatat selisih.
rutCekFisik.post('/', async (req, res) => {
  const b = req.body ?? {}
  const p = new Pemeriksa()
  const kasFisik = p.uang(b.kasFisik, 'kasFisik', 'Isi jumlah uang di laci (boleh 0).', { min: 0 })
  const saldoDilihat = p.uang(b.saldoDilihat, 'saldoDilihat', 'Data saldo tidak valid. Muat ulang halaman.', {
    min: -1_000_000_000_000,
  })
  const diperiksa = daftarId(p, b.diperiksa, 'diperiksa')
  const ada = daftarId(p, b.ada, 'ada')
  const catatan = p.teks(b.catatan, 'catatan', '', { wajib: false, maks: 300 })
  p.selesai()

  const setDiperiksa = new Set(diperiksa)
  const setAda = new Set(ada)
  if (setDiperiksa.size !== diperiksa.length) {
    throw new ErrorHttp(400, 'Data tidak valid.', { diperiksa: 'Daftar berisi ID ganda.' })
  }
  if (setAda.size !== ada.length || ada.some((id) => !setDiperiksa.has(id))) {
    throw new ErrorHttp(400, 'Data tidak valid.', {
      ada: 'Perhiasan yang ditandai ada harus termasuk yang diperiksa.',
    })
  }

  const hasil = await transaksiDb(async (db) => {
    await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
    const { saldo, stok } = await keadaanSekarang(db)

    // Jika data bergeser sejak form dibuka, hasil hitung fisik tidak lagi sebanding dengan buku
    const stokSama = stok.length === setDiperiksa.size && stok.every((s) => setDiperiksa.has(s.id))
    if (saldo !== saldoDilihat || !stokSama) {
      throw new ErrorHttp(
        409,
        'Ada transaksi atau perubahan stok sejak halaman dibuka. Muat ulang data, lalu hitung kembali.',
      )
    }

    const ditemukan = stok.filter((s) => setAda.has(s.id))
    const hilang = stok.filter((s) => !setAda.has(s.id))
    const selisihKas = kasFisik - saldo
    const hilangRingkas = hilang.map((s) => ({
      id: s.id, kode: s.kode, nama: s.nama, kategori: s.kategori, berat: s.berat, kadar: s.kadar,
    }))

    const baris = (
      await db.query(
        `INSERT INTO cek_fisik
           (dibuat_oleh, nama_pembuat, kas_sistem, kas_fisik, selisih_kas,
            stok_sistem_item, stok_sistem_gram, stok_fisik_item, stok_fisik_gram, hilang, catatan)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          req.user.id, req.user.nama, saldo, kasFisik, selisihKas,
          stok.length, jumlahGram(stok), ditemukan.length, jumlahGram(ditemukan),
          JSON.stringify(hilangRingkas), // array harus dikirim sebagai teks JSON
          catatan || null,
        ],
      )
    ).rows[0]

    const detail = [
      selisihKas === 0
        ? 'Kas cocok'
        : `Kas ${selisihKas > 0 ? 'lebih' : 'kurang'} ${rupiah(Math.abs(selisihKas))}`,
      hilang.length === 0
        ? 'stok lengkap'
        : `${hilang.length} item tidak ditemukan (${jumlahGram(hilang)} g)`,
    ].join('; ')
    await catatLog(db, req.user.nama, 'Cek fisik', detail)

    return baris
  })

  res.status(201).json(petaCekFisik(hasil))
})