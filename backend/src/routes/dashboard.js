import { Router } from 'express'
import { query } from '../db.js'
import { wajibLogin } from '../middleware/auth.js'

export const rutDashboard = Router()
rutDashboard.use(wajibLogin)

rutDashboard.get('/data', async (req, res) => {
  const { rows } = await query(`SELECT (waktu AT TIME ZONE 'Asia/Jakarta')::date::text AS tanggal,
    nama, kategori, kadar, berat, total, rincian
    FROM transaksi WHERE jenis = 'penjualan' ORDER BY waktu, id`)
  res.json(rows.map((r) => ({
    tanggal: r.tanggal,
    nama_barang: r.nama,
    kategori_barang: r.rincian?.kategoriBarang ?? r.kategori,
    jenis_emas: r.kategori ? `barang ${r.kategori}` : null,
    ongkos_bikin: r.rincian?.totalOngkos ?? 0,
    berat_emas: r.berat == null ? null : Number(r.berat),
    harga_emas: r.rincian?.harga ?? null,
    total_harga_emas: r.rincian?.nilaiEmas ?? 0,
    total_bayar: r.total == null ? null : Number(r.total),
  })))
})
