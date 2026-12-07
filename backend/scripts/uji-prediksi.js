import assert from 'node:assert/strict'
import { test, mock, after } from 'node:test'
import http from 'node:http'
import jwt from 'jsonwebtoken'

process.env.DATABASE_URL = 'postgresql://mock/test'
process.env.JWT_SECRET = 'rahasia-pengujian-minimal-32-karakter'
process.env.AI_API_KEY = 'kunci-pengujian-minimal-16-karakter'
let payload, key, statusAI = 200, mode = 'normal'
const ai = http.createServer(async (req, res) => {
  key = req.headers['x-api-key']
  let body = ''; for await (const chunk of req) body += chunk
  payload = JSON.parse(body)
  res.writeHead(statusAI, { 'content-type': 'application/json' })
  res.end(JSON.stringify({ versiModel: null, sumberPrediksi: 'fallback_rata7', prediksi: [], ringkasanHorizon: {} }))
})
await new Promise(resolve => ai.listen(0, '127.0.0.1', resolve))
process.env.AI_URL = `http://127.0.0.1:${ai.address().port}`
mock.module('../src/db.js', { namedExports: { query: async (sql) => {
  if (sql.includes('pengaturan')) return { rows: [{ harga_baru: 100, ongkos_bikin_per_gram: 10 }] }
  return { rows: [{ hari_ini: '2025-01-08', awal_riwayat: mode === 'short' ? '2025-01-02' : '2025-01-01', tanggal: '2025-01-02', total_berat: mode === 'empty' ? '0' : '4', total_pendapatan: '400', jumlah_transaksi: mode === 'empty' ? 0 : 2, berat_baru: '1' }] }
}, transaksiDb: async () => {}, pool: {} } })
const { app } = await import('../src/app.js')
const server = app.listen(0)
await new Promise(resolve => server.once('listening', resolve))
after(() => { server.close(); ai.close() })
const url = `http://127.0.0.1:${server.address().port}/api/analitik/prediksi`
const token = role => jwt.sign({ sub: '1', peran: role }, process.env.JWT_SECRET)
const get = (query = '', role = 'owner') => fetch(url + query, { headers: { Authorization: `Bearer ${token(role)}` } })

test('forecast uses seven completed WIB days and today target', async () => {
  const res = await get('?hari=3')
  assert.equal(res.status, 200)
  const result = await res.json()
  assert.equal(result.sumberPrediksi, 'fallback_rata7')
  assert.equal(payload.tanggalTarget, '2025-01-08')
  assert.equal(payload.riwayatHarian.at(-1).tanggal, '2025-01-07')
  assert.equal(payload.horizonHari, 3)
  assert.equal(payload.riwayatHarian.length, 7)
  assert.deepEqual(payload.riwayatHarian[0], { tanggal: '2025-01-01', totalBerat: 0, totalPendapatan: 0, jumlahTransaksi: 0 })
  assert.deepEqual(payload.riwayatHarian[1], { tanggal: '2025-01-02', totalBerat: 4, totalPendapatan: 400, jumlahTransaksi: 2 })
  assert.equal(payload.rasioBarangBaru, 0.25)
  assert.equal(payload.hargaEmasAcuan, 100)
  assert.equal(payload.estimasiOngkosPerGram, 10)
  assert.equal(key, process.env.AI_API_KEY)
})

test('validation, access and unavailable cases', async () => {
  assert.equal((await fetch(url)).status, 401)
  assert.equal((await get('', 'karyawan')).status, 403)
  for (const h of ['0', '8', '1.5', 'abc', '']) assert.equal((await get(`?hari=${h}`)).status, 400)
  mode = 'short'; assert.equal((await get()).status, 503)
  mode = 'empty'; assert.equal((await get()).status, 503)
  mode = 'normal'; statusAI = 401; assert.equal((await get()).status, 503)
})
