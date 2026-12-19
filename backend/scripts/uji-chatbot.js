import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import jwt from 'jsonwebtoken'

const urlDb = process.env.CHATBOT_TEST_DATABASE_URL
assert.ok(urlDb, 'Isi CHATBOT_TEST_DATABASE_URL dengan database disposable goldtrack_chat_uji.')
assert.equal(new URL(urlDb).pathname, '/goldtrack_chat_uji', 'Gunakan database disposable goldtrack_chat_uji.')
process.env.DATABASE_URL = urlDb
process.env.JWT_SECRET = 'kunci-jwt-khusus-pengujian-chatbot-jas'
const { app } = await import('../src/app.js')
const { pool, query } = await import('../src/db.js')
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const api = `http://127.0.0.1:${server.address().port}/api`
const auth = peran => `Bearer ${jwt.sign({ sub: '1', peran }, process.env.JWT_SECRET)}`
const chat = async (question, peran = 'owner') => {
  const response = await fetch(`${api}/analitik/chat`, {
    method: 'POST', headers: { Authorization: auth(peran), 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  })
  return { status: response.status, ...await response.json() }
}

test('chat membaca penjualan langsung dan cocok dengan Rekap pada batas hari WIB', async () => {
  const ids = []
  const tambah = async (waktu, jenis, total) => {
    const { rows } = await query(`INSERT INTO transaksi (waktu, jenis, nama, kategori, berat, total)
      VALUES ($1, $2, 'Uji chatbot', 'baru', 1, $3) RETURNING id`, [waktu, jenis, total])
    ids.push(rows[0].id)
  }
  const tanya = () => chat('Berapa omzet dan jumlah transaksi penjualan pada 2091-08-17?')
  try {
    assert.match((await tanya()).answer, /tidak ada transaksi penjualan/i)
    await tambah('2091-08-16T16:59:59Z', 'penjualan', 9000)
    await tambah('2091-08-16T17:00:00Z', 'penjualan', 2000)
    await tambah('2091-08-17T17:00:00Z', 'penjualan', 8000)
    await tambah('2091-08-17T00:00:00Z', 'kas_masuk', 6000)
    const pertama = await tanya()
    assert.equal(pertama.status, 200)
    assert.match(pertama.answer, /Rp\s*2\.000/)
    assert.match(pertama.answer, /1 transaksi/)
    assert.match(pertama.sources.join(), /PostgreSQL/)
    await tambah('2091-08-17T00:00:00Z', 'penjualan', 1000)
    const rekap = await fetch(`${api}/rekap?tanggal=2091-08-17`, { headers: { Authorization: auth('owner') } })
    assert.equal(rekap.status, 200)
    const { penjualan } = await rekap.json()
    const terbaru = await tanya()
    assert.ok(terbaru.answer.includes(new Intl.NumberFormat('id-ID').format(penjualan.total)))
    assert.ok(terbaru.answer.includes(`${penjualan.jumlah} transaksi`))
    const rentang = await chat('Berapa omzet 2091-08-16 sampai 2091-08-17?')
    assert.match(rentang.answer, /Rp\s*12\.000/)
  } finally {
    await query('DELETE FROM transaksi WHERE id = ANY($1::uuid[])', [ids])
  }
})

test('kategori terlaris meminta ukuran dan melaporkan semua kategori yang seri', async () => {
  const tanya = ukuran => chat(`Kategori apa yang paling banyak terjual${ukuran} pada 2091-08-18?`)
  assert.match((await tanya('')).answer, /jumlah transaksi, berat, atau omzet/i)
  const { rows } = await query(`INSERT INTO transaksi (waktu, jenis, nama, kategori, berat, total) VALUES
    ('2091-08-18T00:00Z', 'penjualan', 'Uji chatbot', 'baru', 1, 1000),
    ('2091-08-18T00:00Z', 'penjualan', 'Uji chatbot', 'lama', 3, 2000) RETURNING id`)
  try {
    assert.match((await tanya(' berdasarkan jumlah transaksi')).answer, /baru dan lama.*1 transaksi/i)
    assert.match((await tanya(' berdasarkan berat')).answer, /lama.*3 gram/i)
    assert.match((await tanya(' berdasarkan omzet')).answer, /lama.*Rp\s*2\.000/i)
  } finally {
    await query('DELETE FROM transaksi WHERE id = ANY($1::uuid[])', [rows.map(r => r.id)])
  }
})

test('stok saat ini tidak menghitung barang terjual', async () => {
  const { rows } = await query(`INSERT INTO stok (nama, kategori, berat, kadar, status, sumber, waktu_keluar) VALUES
    ('Uji chatbot', 'baru', 2.45, '916', 'tersedia', 'pabrik', NULL),
    ('Uji chatbot', 'baru', 50, '916', 'terjual', 'pabrik', now()) RETURNING id`)
  try {
    const result = await chat('Berapa stok saat ini?')
    assert.equal(result.status, 200)
    assert.match(result.answer, /1 barang.*2,45 gram/)
    assert.match(result.sources.join(), /PostgreSQL/)
  } finally {
    await query('DELETE FROM stok WHERE id = ANY($1::uuid[])', [rows.map(r => r.id)])
  }
})

test('pertanyaan ambigu atau tidak didukung tidak diberi angka yang keliru', async () => {
  for (const [question, pesan] of [
    ['Berapa omzet?', /periode/i],
    ['Berapa omzet 2091-02-31?', /tanggal.*valid/i],
    ['Berapa omzet 2091-08-18 sampai 2091-08-17?', /tanggal akhir/i],
    ['Berapa omzet minggu ini per kategori?', /belum mendukung/i],
    ['Berapa omzet buyback minggu ini?', /belum mendukung/i],
    ['Berapa omzet minggu lalu?', /belum mendukung/i],
    ['Berapa prediksi omzet minggu ini?', /prediksi.*belum.*chat/i],
    ['Siapa presiden Indonesia?', /hanya.*penjualan.*stok/i],
  ]) {
    const result = await chat(question)
    assert.equal(result.status, 200, question)
    assert.match(result.answer, pesan, question)
    assert.deepEqual(result.sources, [])
  }
})

test('chat tetap khusus owner dan memvalidasi pertanyaan', async () => {
  const tanpaLogin = await fetch(`${api}/analitik/chat`, { method: 'POST' })
  assert.equal(tanpaLogin.status, 401)
  assert.equal((await chat('Berapa stok saat ini?', 'karyawan')).status, 403)
  for (const question of [undefined, '  ', 123, 'x'.repeat(2001)]) {
    assert.equal((await chat(question)).status, 400)
  }
})

let poolDitutup = false
test('database yang tidak dapat diakses menghasilkan 503, bukan jawaban dari snapshot', async () => {
  await pool.end()
  poolDitutup = true
  const result = await chat('Berapa stok saat ini?')
  assert.equal(result.status, 503)
  assert.match(result.pesan, /database.*tidak dapat diakses/i)
  assert.equal(result.answer, undefined)
})

test.after(async () => {
  await new Promise(resolve => server.close(resolve))
  if (!poolDitutup) await pool.end()
})
