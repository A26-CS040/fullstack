import assert from 'node:assert/strict'
import { test, before, after, mock } from 'node:test'

process.env.DATABASE_URL = 'postgresql://uji-tiruan/tidak-dipakai'
process.env.JWT_SECRET = 'rahasia-pengujian-demo-minimal-32-karakter'
process.env.ALLOW_DEMO_TOOLS = 'true'

const riwayat = [{ id: 'riwayat-lama' }]
const db = { query: async (sql) => {
  if (/DELETE\s+FROM\s+cek_fisik/i.test(sql)) riwayat.length = 0
  return { rows: [] }
} }
mock.module('../src/db.js', { namedExports: {
  query: (...args) => db.query(...args),
  transaksiDb: (fungsi) => fungsi(db),
  pool: {},
} })
const [{ app }, { default: jwt }] = await Promise.all([import('../src/app.js'), import('jsonwebtoken')])
let server, dasar
before(async () => {
  server = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  dasar = `http://127.0.0.1:${server.address().port}`
})
after(() => server?.close())

test('reset demo mempertahankan riwayat lama', async () => {
  const token = jwt.sign({ nama: 'Penguji', peran: 'owner' }, process.env.JWT_SECRET, { subject: '1' })
  const res = await fetch(`${dasar}/api/demo/reset`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
  assert.equal(res.status, 200)
  assert.deepEqual(riwayat, [{ id: 'riwayat-lama' }])
})

test('endpoint cek fisik tidak tersedia', async () => {
  for (const [method, path] of [['GET', ''], ['GET', '/siap'], ['POST', '']]) {
    const res = await fetch(`${dasar}/api/cek-fisik${path}`, { method })
    assert.equal(res.status, 404, `${method} ${path}`)
  }
})
