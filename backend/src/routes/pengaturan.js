import { Router } from 'express'
import { query, transaksiDb } from '../db.js'
import { wajibLogin, wajibPeran } from '../middleware/auth.js'
import { ErrorHttp } from '../utils/errors.js'
import { petaPengaturan } from '../utils/mapper.js'
import { validasiPengaturan } from '../utils/validasi.js'
import { catatLog } from '../utils/log.js'
import { rupiah } from '../utils/format.js'

export const rutPengaturan = Router()
rutPengaturan.use(wajibLogin)

// Semua pengguna yang login boleh membaca (form transaksi butuh harga)
rutPengaturan.get('/', async (req, res) => {
  const { rows } = await query('SELECT * FROM pengaturan WHERE id = 1')
  res.json(petaPengaturan(rows[0]))
})

// Hanya owner yang boleh mengubah
rutPengaturan.put('/', wajibPeran('owner'), async (req, res) => {
  const { nilai, kolom } = validasiPengaturan(req.body)
  if (Object.keys(kolom).length > 0) {
    throw new ErrorHttp(400, 'Data pengaturan tidak valid.', kolom)
  }

  const baru = await transaksiDb(async (db) => {
    const lama = (await db.query('SELECT * FROM pengaturan WHERE id = 1 FOR UPDATE')).rows[0]

    const hasil = (
      await db.query(
        `UPDATE pengaturan
            SET saldo_awal = $1, harga_baru = $2, harga_lama = $3,
                potongan_buyback_per_gram = $4, ongkos_bikin_per_gram = $5,
                diubah_pada = now()
          WHERE id = 1
        RETURNING *`,
        [nilai.saldoAwal, nilai.hargaBaru, nilai.hargaLama, nilai.potongan, nilai.ongkos],
      )
    ).rows[0]

    const perubahan = [
      ['Harga barang baru per gram', lama.harga_baru, hasil.harga_baru],
      ['Harga barang lama per gram', lama.harga_lama, hasil.harga_lama],
      ['Potongan buyback per gram', lama.potongan_buyback_per_gram, hasil.potongan_buyback_per_gram],
      ['Ongkos bikin per gram', lama.ongkos_bikin_per_gram, hasil.ongkos_bikin_per_gram],
      ['Saldo awal kas', lama.saldo_awal, hasil.saldo_awal],
    ].filter(([, a, b]) => a !== b)

    // Perubahan dicatat di log, dan batal bersama jika update gagal
    if (perubahan.length > 0) {
      await catatLog(
        db,
        req.user.nama,
        'Ubah pengaturan',
        perubahan.map(([k, a, b]) => `${k}: ${rupiah(a)} → ${rupiah(b)}`).join('; '),
      )
    }
    return hasil
  })

  res.json(petaPengaturan(baru))
})