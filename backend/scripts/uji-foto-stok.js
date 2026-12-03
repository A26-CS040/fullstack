import assert from 'node:assert/strict'
import { test, before, after, mock } from 'node:test'
import { randomUUID } from 'node:crypto'
import { readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'

process.env.DATABASE_URL = 'postgresql://uji-tiruan/tidak-dipakai'
process.env.JWT_SECRET = 'rahasia-pengujian-foto-minimal-32-karakter'

let item = null
let gagal = false
const db = {
  async query(sql, params = []) {
    if (sql.startsWith('SELECT * FROM stok ORDER')) return { rows: item ? [structuredClone(item)] : [] }
    if (sql.startsWith('SELECT * FROM stok WHERE id')) return { rows: item?.id === params[0] ? [structuredClone(item)] : [] }
    if (sql.startsWith('INSERT INTO stok')) {
      item = { id: randomUUID(), nama: params[0], berat: params[1], kadar: params[2], foto_nama: params[3] }
      return { rows: [structuredClone(item)] }
    }
    if (sql.startsWith('UPDATE stok')) {
      if (gagal) throw new Error('DB gagal')
      Object.assign(item, { nama: params[0], berat: params[1], kadar: params[2], foto_nama: params[3] })
      return { rows: [structuredClone(item)] }
    }
    if (sql.startsWith('INSERT INTO log_aktivitas')) return { rows: [] }
    throw new Error(`Query belum ditirukan: ${sql}`)
  },
}
mock.module('../src/db.js', { namedExports: { query: (...args) => db.query(...args), transaksiDb: (fn) => fn(db) } })
const [{ default: express }, { rutStok }, { default: jwt }, { folderFoto }] = await Promise.all([
  import('express'), import('../src/routes/stok.js'), import('jsonwebtoken'), import('../src/utils/unggah.js'),
])
const app = express()
app.use(express.json())
app.use('/stok', rutStok)
app.use((err, req, res, next) => res.status(err.status ?? 500).json({ pesan: err.message }))
let server, base, token
const dibuat = new Set()
const form = (namaFile = 'foto.jpg') => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ nama: 'Cincin', berat: '2', kadar: '22K' })) f.append(k, v)
  if (namaFile) f.append('foto', new Blob([Buffer.from('/9j/2Q==', 'base64')], { type: 'image/jpeg' }), namaFile)
  return f
}
const kirim = async (path, method = 'GET', body) => {
  const res = await fetch(base + path, { method, headers: { Authorization: `Bearer ${token}` }, body })
  return { status: res.status, data: await res.json() }
}
before(async () => {
  token = jwt.sign({ nama: 'Penguji', peran: 'owner' }, process.env.JWT_SECRET, { subject: '1' })
  server = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://127.0.0.1:${server.address().port}/stok`
})
after(async () => {
  await Promise.all([...dibuat].map((nama) => unlink(join(folderFoto, nama)).catch(() => {})))
  server?.close()
})

test('foto stok dapat dibuat, dilihat, diganti dan dipertahankan', async () => {
  const tambah = await kirim('', 'POST', form())
  assert.equal(tambah.status, 201)
  const lama = tambah.data.foto
  dibuat.add(lama)
  assert.equal((await kirim('')).data[0].foto, lama)
  assert.equal((await kirim(`/${item.id}`)).data.foto, lama)
  const tanpaFoto = await kirim(`/${item.id}`, 'PUT', form(null))
  assert.equal(tanpaFoto.status, 200)
  assert.equal(tanpaFoto.data.foto, lama)
  const edit = await kirim(`/${item.id}`, 'PUT', form('baru.jpeg'))
  assert.equal(edit.status, 200)
  dibuat.add(edit.data.foto)
  assert.notEqual(edit.data.foto, lama)
  await assert.rejects(readFile(join(folderFoto, lama)), { code: 'ENOENT' })
  assert.ok((await readFile(join(folderFoto, edit.data.foto))).length)
})
