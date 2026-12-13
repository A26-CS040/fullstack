import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer as createHttpServer } from 'node:http'
import { createServer } from 'vite'

test('API mempertahankan respons, autentikasi, unggahan, dan galat', async () => {
  let request
  const http = createHttpServer((req, res) => {
    request = req
    if (req.url === '/ditolak') {
      res.writeHead(401, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ pesan: 'ditolak', kolom: { nama: 'wajib' } }))
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end('{"hasil":1}')
    }
  })
  await new Promise((resolve) => http.listen(0, '127.0.0.1', resolve))
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', define: { 'import.meta.env.VITE_API_URL': JSON.stringify(`http://127.0.0.1:${http.address().port}`) } })
  try {
    const { api, ApiError } = await server.ssrLoadModule('/src/api.js')
    globalThis.sessionStorage = { getItem: () => 'token' }
    let event
    globalThis.window = { dispatchEvent: (value) => { event = value.type } }
    assert.deepEqual(await api.get('/uji'), { hasil: 1 })
    assert.equal(request.headers.authorization, 'Bearer token')
    const form = new FormData()
    form.append('nama', 'cincin')
    await api.upload('/unggah', form)
    assert.match(request.headers['content-type'], /^multipart\/form-data; boundary=/)
    await assert.rejects(api.get('/ditolak'), (error) => error instanceof ApiError && error.status === 401 && error.kolom.nama === 'wajib')
    assert.equal(event, 'sesi-habis')
    await new Promise((resolve) => http.close(resolve))
    await assert.rejects(api.get('/uji'), (error) => error instanceof ApiError && error.status === 0)
  } finally {
    if (http.listening) await new Promise((resolve) => http.close(resolve))
    await server.close()
    delete globalThis.sessionStorage
    delete globalThis.window
  }
})
