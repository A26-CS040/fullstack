import { Router } from 'express'
import { query, transaksiDb } from '../db.js'
import { wajibLogin } from '../middleware/auth.js'
import { petaStok } from '../utils/mapper.js'
import { Pemeriksa } from '../utils/validasiForm.js'
import { KADAR } from '../utils/konstanta.js'
import { catatLog } from '../utils/log.js'
import { ErrorHttp } from '../utils/errors.js'
import { bacaForm, simpanFoto, hapusFoto } from '../utils/unggah.js'

export const rutStok = Router()
rutStok.use(wajibLogin)

rutStok.get('/', async (req, res) => {
  const { rows } = await query('SELECT * FROM stok ORDER BY waktu_masuk DESC, kode DESC')
  res.json(rows.map(petaStok))
})

rutStok.get('/:id', async (req, res) => {
  const p = new Pemeriksa()
  const id = p.uuid(req.params.id, 'id', 'ID stok tidak valid.')
  p.selesai()
  const { rows } = await query('SELECT * FROM stok WHERE id = $1', [id])
  if (!rows[0]) throw new ErrorHttp(404, 'Stok tidak ditemukan.')
  res.json(petaStok(rows[0]))
})

// Tambah barang baru dari pabrik
rutStok.post('/', async (req, res) => {
  const { body: b, foto } = await bacaForm(req)
  const p = new Pemeriksa()
  const nama = p.teks(b.nama, 'nama', 'Nama perhiasan wajib diisi.')
  const berat = p.berat(b.berat, 'berat', 'Berat harus lebih dari 0 gram.')
  const kadar = p.pilihan(b.kadar, 'kadar', KADAR, 'Kadar tidak valid.')
  p.selesai()

  const fotoNama = await simpanFoto(foto)
  try {
    const item = await transaksiDb(async (db) => {
      const baru = (
        await db.query(
          `INSERT INTO stok (nama, kategori, berat, kadar, sumber, foto_nama)
           VALUES ($1, 'baru', $2, $3, 'pabrik', $4) RETURNING *`,
          [nama, berat, kadar, fotoNama],
        )
      ).rows[0]
      await catatLog(db, req.user.nama, 'Tambah stok', `${nama}, ${berat} g, ${kadar} (barang baru)`)
      return baru
    })

    res.status(201).json(petaStok(item))
  } catch (err) {
    await hapusFoto(fotoNama)
    throw err
  }
})

// Edit data barang. Foto lama dipertahankan kecuali ada foto baru.
rutStok.put('/:id', async (req, res) => {
  const { body: b, foto } = await bacaForm(req)
  const p = new Pemeriksa()
  const id = p.uuid(req.params.id, 'id', 'ID stok tidak valid.')
  const nama = p.teks(b.nama, 'nama', 'Nama perhiasan wajib diisi.')
  const berat = p.berat(b.berat, 'berat', 'Berat harus lebih dari 0 gram.')
  const kadar = p.pilihan(b.kadar, 'kadar', KADAR, 'Kadar tidak valid.')
  p.selesai()

  const fotoBaru = await simpanFoto(foto)
  try {
    const { item, fotoLama } = await transaksiDb(async (db) => {
      const lama = (await db.query('SELECT * FROM stok WHERE id = $1 FOR UPDATE', [id])).rows[0]
      if (!lama) throw new ErrorHttp(404, 'Stok tidak ditemukan.')
      if (lama.status === 'terjual') throw new ErrorHttp(409, 'Stok yang sudah terjual tidak bisa diedit.')
      const baru = (
        await db.query(
          `UPDATE stok SET nama = $1, berat = $2, kadar = $3, foto_nama = $4 WHERE id = $5 RETURNING *`,
          [nama, berat, kadar, fotoBaru ?? lama.foto_nama, id],
        )
      ).rows[0]
      await catatLog(db, req.user.nama, 'Edit stok', `${lama.kode}: ${nama}, ${berat} g, ${kadar}${fotoBaru ? ' (foto diganti)' : ''}`)
      return { item: baru, fotoLama: lama.foto_nama }
    })

    if (fotoBaru) await hapusFoto(fotoLama)
    res.json(petaStok(item))
  } catch (err) {
    await hapusFoto(fotoBaru)
    throw err
  }
})