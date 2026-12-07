import assert from 'node:assert/strict'
import { test, mock } from 'node:test'
import jwt from 'jsonwebtoken'

process.env.DATABASE_URL = 'postgresql://uji-tiruan/tidak-dipakai'
process.env.JWT_SECRET = 'rahasia-pengujian-dashboard-minimal-32-karakter'
const normal = { tanggal: '2025-01-02', nama: 'Cincin', kategori: 'baru', berat: '2.50', kadar: '22K', total: '5200000', rincian: { harga: 2000000, ongkos: 80000, nilaiEmas: 5000000, totalOngkos: 200000 } }
const impor = { ...normal, nama: 'Gelang', rincian: { harga: 1900000, ongkos: 300000, nilaiEmas: 4750000, totalOngkos: 300000, kategoriBarang: 'Gelang' } }
let sqlDipakai = ''
mock.module('../src/db.js', { namedExports: { query: async (sql) => { sqlDipakai = sql; return { rows: [impor, ...Array(5000).fill(normal)] } }, transaksiDb: async () => {}, pool: {} } })
const { app } = await import('../src/app.js')
const server = app.listen(0)
await new Promise((resolve) => server.once('listening', resolve))
const url = `http://127.0.0.1:${server.address().port}/api/dashboard/data`
const token = (peran) => jwt.sign({ sub: '1', peran }, process.env.JWT_SECRET)

test('dashboard dilindungi dan mengembalikan seluruh penjualan dengan kolom CSV', async () => {
  try {
    assert.equal((await fetch(url)).status, 401)
    assert.equal((await fetch(url, { headers: { Authorization: `Bearer ${token('karyawan')}` } })).status, 200)
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token('owner')}` } })
    assert.equal(response.status, 200)
    const data = await response.json()
    assert.equal(data.length, 5001)
    assert.deepEqual(data[0], { tanggal: '2025-01-02', nama_barang: 'Gelang', kategori_barang: 'Gelang', jenis_emas: 'barang baru', ongkos_bikin: 300000, berat_emas: 2.5, harga_emas: 1900000, total_harga_emas: 4750000, total_bayar: 5200000 })
    assert.deepEqual(data[1], { tanggal: '2025-01-02', nama_barang: 'Cincin', kategori_barang: 'baru', jenis_emas: 'barang baru', ongkos_bikin: 200000, berat_emas: 2.5, harga_emas: 2000000, total_harga_emas: 5000000, total_bayar: 5200000 })
    assert.match(sqlDipakai, /jenis\s*=\s*'penjualan'/i)
    assert.doesNotMatch(sqlDipakai, /\bLIMIT\b/i)
    assert.match(sqlDipakai, /Asia\/Jakarta/)
  } finally { server.close() }
})
