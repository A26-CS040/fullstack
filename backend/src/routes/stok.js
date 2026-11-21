import { Router } from 'express'
import { query, transaksiDb } from '../db.js'
import { wajibLogin } from '../middleware/auth.js'
import { petaStok } from '../utils/mapper.js'
import { Pemeriksa } from '../utils/validasiForm.js'
import { KADAR } from '../utils/konstanta.js'
import { catatLog } from '../utils/log.js'

export const rutStok = Router()
rutStok.use(wajibLogin)

rutStok.get('/', async (req, res) => {
  const { rows } = await query('SELECT * FROM stok ORDER BY waktu_masuk DESC, kode DESC')
  res.json(rows.map(petaStok))
})

// Tambah barang baru dari pabrik
rutStok.post('/', async (req, res) => {
  const b = req.body ?? {}
  const p = new Pemeriksa()
  const nama = p.teks(b.nama, 'nama', 'Nama perhiasan wajib diisi.')
  const berat = p.berat(b.berat, 'berat', 'Berat harus lebih dari 0 gram.')
  const kadar = p.pilihan(b.kadar, 'kadar', KADAR, 'Kadar tidak valid.')
  p.selesai()

  const item = await transaksiDb(async (db) => {
    const baru = (
      await db.query(
        `INSERT INTO stok (nama, kategori, berat, kadar, sumber)
         VALUES ($1, 'baru', $2, $3, 'pabrik') RETURNING *`,
        [nama, berat, kadar],
      )
    ).rows[0]
    await catatLog(db, req.user.nama, 'Tambah stok', `${nama}, ${berat} g, ${kadar} (barang baru)`)
    return baru
  })

  res.status(201).json(petaStok(item))
})