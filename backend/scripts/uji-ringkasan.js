import assert from 'node:assert/strict'
import { test, mock, after } from 'node:test'
import http from 'node:http'
import jwt from 'jsonwebtoken'

process.env.DATABASE_URL = 'postgresql://mock/test'
process.env.JWT_SECRET = 'rahasia-pengujian-minimal-32-karakter'
process.env.AI_API_KEY = 'kunci-pengujian-minimal-16-karakter'
let payload, aiStatus = 200, calls = []
const ai = http.createServer(async (req, res) => {
  let body = ''; for await (const chunk of req) body += chunk
  calls.push(req.url)
  if (req.url === '/ringkasan/harian') payload = JSON.parse(body)
  res.writeHead(aiStatus, { 'content-type': 'application/json' })
  res.end(JSON.stringify(req.url === '/ringkasan/harian' ? { ringkasan: 'ok' } : { prediksi: [], ringkasanHorizon: { totalPrediksiBerat: 5, rentangTotalBerat: { min: 4, max: 6 }, totalEstimasiOmzet: 500 } }))
})
await new Promise(resolve => ai.listen(0, '127.0.0.1', resolve))
process.env.AI_URL = `http://127.0.0.1:${ai.address().port}`
mock.module('../src/db.js', { namedExports: { query: async (sql) => {
  if (sql.includes('hari_ini')) return { rows: [{ hari_ini: '2025-01-08', awal_riwayat: null }] }
  if (sql.includes("::date::text AS t")) return { rows: [{ t: '2025-01-08' }] }
  if (sql.includes('pengaturan')) return { rows: [{ saldo_awal: 100, harga_baru: 100, harga_lama: 80, ongkos_bikin_per_gram: 10, potongan_buyback_per_gram: 5 }] }
  if (sql.includes('FROM transaksi') && sql.includes('GROUP BY')) return { rows: [{ jenis: 'penjualan', kategori: 'baru', jumlah: 2, total: '200', gram: '2' }, { jenis: 'kas_masuk', kategori: null, jumlah: 1, total: '20', gram: '0' }, { jenis: 'buyback', kategori: 'lama', jumlah: 1, total: '30', gram: '1' }] }
  if (sql.includes('AS efek')) return { rows: [{ efek: '50' }] }
  return { rows: [{ jenis: 'penjualan', kategori: 'baru', berat: 2, total: 200, rincian: { harga: 200 }, nama: 'SECRET' }] }
}, transaksiDb: async () => {}, pool: {} } })
const { app } = await import('../src/app.js')
const server = app.listen(0); await new Promise(resolve => server.once('listening', resolve))
after(() => { server.close(); ai.close() })
const url = `http://127.0.0.1:${server.address().port}/api/analitik/ringkasan`
const get = (suffix = '', role = 'owner') => fetch(url + suffix, { headers: { Authorization: `Bearer ${jwt.sign({ sub: '1', peran: role }, process.env.JWT_SECRET)}` } })
test('owner receives summary with actual aggregates and no protected details', async () => {
  const res = await get('?tanggal=2025-01-07')
  assert.equal(res.status, 200)
  assert.deepEqual(payload.rekapKas, { totalPemasukan: 220, totalPengeluaran: 30, saldoAkhir: 340 })
  assert.deepEqual(payload.rekapPenjualan, { totalBerat: 2, totalPendapatan: 200, jumlahTransaksi: 2, kategoriTerlaris: 'baru' })
  assert.equal(payload.prediksi, null)
  assert.equal(payload.catatanAnomali, 'Terdapat 1 transaksi yang melanggar aturan standar.')
  assert.ok(!JSON.stringify(payload).includes('SECRET'))
  assert.deepEqual(calls, ['/ringkasan/harian'])
})
test('access, date validation and AI failure', async () => {
  assert.equal((await fetch(url)).status, 401)
  assert.equal((await get('', 'karyawan')).status, 403)
  assert.equal((await get('?tanggal=2025-02-30')).status, 400)
  assert.equal((await get('?tanggal=2025-01-01&tanggal=2025-01-02')).status, 400)
  aiStatus = 503; assert.equal((await get('?tanggal=2025-01-07')).status, 503)
})
