import { Router } from 'express'
import { transaksiDb } from '../db.js'
import { config } from '../config.js'
import { wajibLogin, wajibPeran } from '../middleware/auth.js'
import { ErrorHttp } from '../utils/errors.js'
import { catatLog } from '../utils/log.js'

export const rutDemo = Router()
rutDemo.use(wajibLogin, wajibPeran('owner'))
// Di server sungguhan, ALLOW_DEMO_TOOLS harus false
rutDemo.use((req, res, next) =>
  config.demoTools ? next() : next(new ErrorHttp(403, 'Alat demo dinonaktifkan di server ini.')),
)

// [uang masuk, uang keluar] dalam juta rupiah, 14 hari (yang terakhir = hari ini)
const HARIAN = [
  [8.2, 2.1], [9.5, 3.4], [6.8, 1.9], [11.2, 4.6], [10.4, 2.8],
  [7.9, 3.1], [13.6, 5.2], [9.1, 2.4], [10.8, 3.9], [8.6, 2.2],
  [12.3, 4.1], [7.4, 1.8], [10.9, 4.5], [12.75, 3.9],
]
const NAMA = ['Cincin polos', 'Kalung rantai', 'Gelang rantai', 'Anting bulat', 'Liontin hati']

const SQL_CONTOH = `
  INSERT INTO transaksi (waktu, jenis, nama, kategori, berat, kadar, total, rincian, dibuat_oleh)
  VALUES (
    LEAST(now(),
      ((date_trunc('day', now() AT TIME ZONE 'Asia/Jakarta')
        - make_interval(days => $1) + make_interval(hours => $2)) AT TIME ZONE 'Asia/Jakarta')),
    $3, $4, $5, $6, '17K', $7, '{"contoh": true}', $8)`

rutDemo.post('/isi-contoh', async (req, res) => {
  const jumlah = await transaksiDb(async (db) => {
    const ada = (await db.query('SELECT count(*)::int AS n FROM transaksi')).rows[0].n
    if (ada > 0) {
      throw new ErrorHttp(409, 'Data contoh hanya bisa diisi saat belum ada transaksi. Reset data dulu.')
    }

    let n = 0
    for (const [i, [masuk, keluar]] of HARIAN.entries()) {
      const hariMundur = HARIAN.length - 1 - i
      const buat = async (jam, jenis, total, urut) => {
        const harga = jenis === 'penjualan' ? 2100000 : 2030000
        const berat = Math.max(Math.round((total / harga) * 100) / 100, 0.01)
        await db.query(SQL_CONTOH, [
          hariMundur, jam, jenis, NAMA[(i + urut) % NAMA.length],
          jenis === 'penjualan' ? 'baru' : 'lama', berat, total, req.user.id,
        ])
        n++
      }
      await buat(9, 'penjualan', Math.round(masuk * 1_000_000 * 0.6), 0)
      await buat(11, 'buyback', Math.round(keluar * 1_000_000), 1)
      await buat(13, 'penjualan', Math.round(masuk * 1_000_000 * 0.4), 2)
    }
    await catatLog(db, req.user.nama, 'Data contoh', `Mengisi ${n} transaksi contoh (14 hari)`)
    return n
  })
  res.status(201).json({ pesan: `${jumlah} transaksi contoh ditambahkan.` })
})

rutDemo.post('/reset', async (req, res) => {
  await transaksiDb(async (db) => {
    await db.query('DELETE FROM transaksi')
    await db.query('DELETE FROM stok WHERE NOT stok_awal')
    await db.query(
      `UPDATE stok SET status = 'tersedia', waktu_keluar = NULL, transaksi_id = NULL WHERE stok_awal`,
    )
    await db.query('DELETE FROM log_aktivitas')
    await db.query('DELETE FROM cek_fisik')
    await db.query(`SELECT setval('stok_kode_seq', GREATEST((SELECT count(*) FROM stok), 1))`)
    await catatLog(
      db, req.user.nama, 'Reset data',
      'Semua transaksi dihapus dan stok dikembalikan ke data awal',
    )
  })
  res.json({ pesan: 'Data dikembalikan ke kondisi awal.' })
})