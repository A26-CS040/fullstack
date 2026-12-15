import assert from 'node:assert/strict'
import http from 'node:http'
import jwt from 'jsonwebtoken'

const dengar = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)))
const tutup = (server) => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
const bacaJson = (req) => new Promise((resolve, reject) => {
  let body = ''
  req.setEncoding('utf8')
  req.on('data', (chunk) => { body += chunk })
  req.on('end', () => {
    try { resolve(JSON.parse(body)) } catch (error) { reject(error) }
  })
  req.on('error', reject)
})

const kunciJwt = 'uji-rag-jwt-secret-minimal-tiga-puluh-dua-karakter'
let permintaanRag
const rag = http.createServer(async (req, res) => {
  if (req.url === '/chat') {
    permintaanRag = { headers: req.headers, body: await bacaJson(req) }
    res.setHeader('Content-Type', 'application/json')
    return res.end(JSON.stringify({ answer: 'Jawaban RAG', sources: ['panduan.md'] }))
  }
  if (req.url === '/invalid/chat') {
    res.setHeader('Content-Type', 'application/json')
    return res.end(JSON.stringify({ answer: 123, sources: 'bukan-array' }))
  }
  if (req.url === '/slow/chat') {
    req.on('close', () => res.destroy())
    return
  }
  if (req.url === '/redirect/chat') {
    res.writeHead(302, { Location: '/chat' })
    return res.end()
  }
  res.writeHead(404).end()
})

const portRag = await dengar(rag)
process.env.DATABASE_URL = 'postgres://uji:uji@127.0.0.1:1/uji'
process.env.JWT_SECRET = kunciJwt
process.env.RAG_API_URL = `http://127.0.0.1:${portRag}`
process.env.RAG_API_KEY = 'kunci-rag-uji'
const { app } = await import('../src/app.js')
const { config } = await import('../src/config.js')
const backend = http.createServer(app)
const portBackend = await dengar(backend)
const url = `http://127.0.0.1:${portBackend}/api/analitik/chat`
const token = (peran) => jwt.sign({ sub: '1', username: 'uji', nama: 'Uji', peran }, kunciJwt)
const kirim = (body, peran = 'owner') => fetch(url, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token(peran)}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

try {
  let response = await kirim({ question: '  Apa harga emas?  ' })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { answer: 'Jawaban RAG', sources: ['panduan.md'] })
  assert.deepEqual(permintaanRag.body, { question: 'Apa harga emas?' })
  assert.equal(permintaanRag.headers['x-api-key'], 'kunci-rag-uji')

  response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  assert.equal(response.status, 401)
  response = await kirim({ question: 'Tidak boleh' }, 'karyawan')
  assert.equal(response.status, 403)

  for (const question of [undefined, '', '   ', 1, 'x'.repeat(2001)]) {
    response = await kirim({ question })
    assert.equal(response.status, 400)
  }

  response = await kirim({ question: 'x'.repeat(2000) })
  assert.equal(response.status, 200)
  config.ragKey = ''
  response = await kirim({ question: 'Kunci kosong' })
  assert.equal(response.status, 503)
  config.ragKey = 'kunci-rag-uji'

  config.ragUrl = `http://127.0.0.1:${portRag}/invalid`
  response = await kirim({ question: 'Respons rusak' })
  assert.equal(response.status, 503)

  config.ragUrl = `http://127.0.0.1:${portRag}/redirect`
  response = await kirim({ question: 'Redirect' })
  assert.equal(response.status, 503)

  config.ragUrl = `http://127.0.0.1:${portRag}/slow`
  const mulai = Date.now()
  response = await kirim({ question: 'Timeout' })
  assert.equal(response.status, 503)
  assert.ok(Date.now() - mulai >= 14500 && Date.now() - mulai < 20000)

  await tutup(rag)
  response = await kirim({ question: 'Layanan mati' })
  assert.equal(response.status, 503)
  console.log('uji-rag: semua uji lulus')
} finally {
  if (rag.listening) await tutup(rag)
  await tutup(backend)
}
