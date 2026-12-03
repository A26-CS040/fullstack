import assert from 'node:assert/strict'
import { test, before, after, mock } from 'node:test'
import { randomUUID } from 'node:crypto'
import { readdir } from 'node:fs/promises'

// Semua query dibuat tiruan: skrip ini tidak pernah membuka DATABASE_URL atau mengubah data lokal.
process.env.DATABASE_URL = 'postgresql://uji-tiruan/tidak-dipakai'
process.env.JWT_SECRET = 'rahasia-pengujian-kasir-minimal-32-karakter'

const awal = {
  stok: [
    { id: '11111111-1111-4111-8111-111111111111', kode: 'CA-0001', nama: 'Cincin uji', kategori: 'baru', berat: 2.5, kadar: '22K', status: 'tersedia' },
    { id: '22222222-2222-4222-8222-222222222222', kode: 'CA-0002', nama: 'Gelang uji', kategori: 'lama', berat: 3, kadar: '17K', status: 'tersedia' },
  ],
  transaksi: [],
  log: [],
}
let data
const salin = (v) => structuredClone(v)
let gagalStok = false
const db = {
  async query(sql, params = []) {
    if (sql.startsWith('SELECT * FROM pengaturan')) return { rows: [{ harga_baru: 2_000_000, harga_lama: 1_800_000, ongkos_bikin_per_gram: 100_000 }] }
    if (sql.startsWith('SELECT * FROM stok WHERE id = ANY')) {
      const rows = data.stok.filter((s) => params[0].includes(s.id)).sort((a, b) => a.id.localeCompare(b.id))
      return { rows: salin(rows) }
    }
    if (sql.startsWith('SELECT * FROM stok WHERE id = $1 FOR UPDATE')) {
      const item = data.stok.find((s) => s.id === params[0])
      return { rows: item ? [salin(item)] : [] }
    }
    if (sql.startsWith('INSERT INTO transaksi')) {
      const jualan = sql.includes("'penjualan'")
      const trx = jualan ? {
        id: params[0], jenis: 'penjualan', nama: params[1], kategori: params[2], berat: params[3], kadar: params[4],
        no_surat: params[5], total: params[6], rincian: params[7], stok_id: params[8], kode_stok: params[9],
        dibuat_oleh: params[10], metode_pembayaran: params[11], uang_diterima: params[12],
      } : {
        id: params[0], jenis: 'buyback', nama: params[1], kategori: 'lama', berat: params[2], kadar: params[3],
        no_surat: params[4], total: params[5], rincian: params[6], stok_id: params[7], kode_stok: params[8],
        dibuat_oleh: params[9], metode_pembayaran: params[10], uang_diterima: null,
      }
      data.transaksi.push(trx)
      return { rows: [salin(trx)] }
    }
    if (sql.startsWith("UPDATE stok SET status = 'terjual'")) {
      const item = data.stok.find((s) => s.id === params[1])
      Object.assign(item, { status: 'terjual', transaksi_id: params[0] })
      return { rows: [] }
    }
    if (sql.startsWith('INSERT INTO stok')) {
      if (gagalStok) throw new Error('Kegagalan DB tiruan')
      const item = { id: randomUUID(), kode: 'CA-BB01', nama: params[0], berat: params[1], kadar: params[2], foto_nama: sql.includes('transaksi_id') ? params[4] : params[3] }
      data.stok.push(item)
      return { rows: [salin(item)] }
    }
    if (sql.startsWith('INSERT INTO log_aktivitas')) {
      data.log.push(params)
      return { rows: [] }
    }
    throw new Error(`Query belum ditirukan: ${sql}`)
  },
}
mock.module('../src/db.js', {
  namedExports: {
    query: (...args) => db.query(...args),
    transaksiDb: async (fungsi) => {
      const cadangan = salin(data)
      try { return await fungsi(db) } catch (err) { data = cadangan; throw err }
    },
    pool: {},
  },
})

const [{ default: express }, { rutTransaksi }, { rutStok }, { default: jwt }] = await Promise.all([
  import('express'), import('../src/routes/transaksi.js'), import('../src/routes/stok.js'), import('jsonwebtoken'),
])
const penangkapError = (err, req, res, next) => {
  res.status(err.status ?? 500).json({ pesan: err.message, kolom: err.kolom })
}
const { folderFoto } = await import('../src/utils/unggah.js')
const app = express()
app.use(express.json({ limit: '100kb' }))
app.use('/api/transaksi', rutTransaksi)
app.use('/api/stok', rutStok)
app.use(penangkapError)
let server
let dasar
let token
const panggil = async (jalur, body, mentah = false) => {
  const res = await fetch(dasar + jalur, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, ...(mentah ? {} : { 'Content-Type': 'application/json' }) },
    body: mentah ? body : JSON.stringify(body),
  })
  return { status: res.status, data: await res.json() }
}
const jual = { stokId: awal.stok[0].id, harga: 2_000_000, ongkos: 100_000 }

before(async () => {
  token = jwt.sign({ username: 'uji', nama: 'Penguji', peran: 'owner' }, process.env.JWT_SECRET, { subject: '1' })
  server = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  dasar = `http://127.0.0.1:${server.address().port}/api/transaksi`
})
after(() => server?.close())

test('penjualan lama tetap dihitung server dan override diaudit', async () => {
  data = salin(awal)
  const biasa = await panggil('/penjualan', { ...jual, uangDiterima: 5_500_000 })
  assert.equal(biasa.status, 201)
  assert.equal(biasa.data.total, 5_250_000)
  assert.equal(biasa.data.metodePembayaran, 'tunai')
  assert.equal(biasa.data.uangDiterima, 5_500_000)

  data = salin(awal)
  const ubah = await panggil('/penjualan', { ...jual, totalAkhir: 5_000_000, metodePembayaran: 'tunai' })
  assert.equal(ubah.status, 201)
  assert.equal(ubah.data.total, 5_000_000)
  assert.equal(ubah.data.rincian.totalHitung, 5_250_000)
  assert.equal(ubah.data.rincian.totalAkhir, 5_000_000)
  assert.equal(ubah.data.metodePembayaran, 'tunai')
})

test('pembayaran dan uang tunai tidak valid ditolak', async () => {
  data = salin(awal)
  for (const body of [
    { ...jual, metodePembayaran: 'transfer' },
    { ...jual, metodePembayaran: 'qris' },
    { ...jual, metodePembayaran: 'kartu' },
    { ...jual, uangDiterima: 5_000_000 },
    { ...jual, totalAkhir: 0 },
  ]) {
    const hasil = await panggil('/penjualan', body)
    assert.equal(hasil.status, 400, JSON.stringify(hasil.data))
  }
  assert.equal(data.transaksi.length, 0)
  assert.equal(data.stok[0].status, 'tersedia')
})

test('batch atomik, menolak ID duplikat dan penjualan ganda', async () => {
  data = salin(awal)
  const ids = awal.stok.map((s) => s.id)
  const duplikat = await panggil('/penjualan-batch', { items: [{ stokId: ids[0] }, { stokId: ids[0] }] })
  assert.equal(duplikat.status, 400)
  assert.equal(data.transaksi.length, 0)

  const sukses = await panggil('/penjualan-batch', {
    items: [{ stokId: ids[0], totalAkhir: 5_100_000 }, { stokId: ids[1] }],
    uangDiterima: 11_000_000,
  })
  assert.equal(sukses.status, 201, JSON.stringify(sukses.data))
  assert.equal(sukses.data.length, 2)
  assert.equal(sukses.data[1].total, 5_400_000)
  assert.ok(data.stok.every((s) => s.status === 'terjual'))

  const ganda = await panggil('/penjualan-batch', { items: [{ stokId: ids[0] }] })
  assert.equal(ganda.status, 409)
  assert.equal(data.transaksi.length, 2)

  data = salin(awal)
  data.stok[1].status = 'terjual'
  const gagal = await panggil('/penjualan-batch', { items: ids.map((stokId) => ({ stokId })) })
  assert.equal(gagal.status, 409)
  assert.equal(data.transaksi.length, 0)
  assert.equal(data.stok[0].status, 'tersedia')
})

const buyback = {
  nama: 'Emas uji', beratTimbang: 3, kadar: '17K', hargaLama: 1_800_000,
  potonganPerGram: 20_000, potonganTambahan: 0,
}
test('buyback menerima totalAkhir dan foto multipart, rumus tetap diaudit', async () => {
  data = salin(awal)
  const form = new FormData()
  for (const [kunci, nilai] of Object.entries({ ...buyback, totalAkhir: 5_200_000, metodePembayaran: 'tunai' })) form.append(kunci, String(nilai))
  // JPEG 1x1 piksel; hanya untuk pengujian parser dan tanda file.
  const jpeg = Buffer.from('/9j/2Q==', 'base64')
  form.append('foto', new Blob([jpeg], { type: 'image/jpeg' }), 'pelanggan.jpg')
  const hasil = await panggil('/buyback', form, true)
  const namaFoto = data.stok.at(-1).foto_nama
  assert.match(namaFoto, /^[0-9a-f-]+\.jpg$/)
  assert.equal(hasil.status, 201, JSON.stringify(hasil.data))
  assert.equal(hasil.data.total, 5_200_000)
  assert.equal(hasil.data.metodePembayaran, 'tunai')
  assert.equal(hasil.data.rincian.totalHitung, 5_340_000)
  assert.equal(hasil.data.rincian.totalAkhir, 5_200_000)
  const masuk = data.stok.at(-1)
  assert.match(masuk.foto_nama, /^[0-9a-f-]+\.jpg$/)
})

test('foto palsu atau lebih dari 2 MB ditolak; foto dihapus saat transaksi gagal', async () => {
  data = salin(awal)
  const form = new FormData()
  for (const [kunci, nilai] of Object.entries(buyback)) form.append(kunci, String(nilai))
  form.append('foto', new Blob([Buffer.alloc(100)], { type: 'image/jpeg' }), 'palsu.jpg')
  assert.equal((await panggil('/buyback', form, true)).status, 400)

  const besar = new FormData()
  for (const [kunci, nilai] of Object.entries(buyback)) besar.append(kunci, String(nilai))
  besar.append('foto', new Blob([Buffer.alloc(2 * 1024 * 1024 + 1)], { type: 'image/png' }), 'besar.png')
  assert.equal((await panggil('/buyback', besar, true)).status, 400)

  const valid = new FormData()
  for (const [kunci, nilai] of Object.entries(buyback)) valid.append(kunci, String(nilai))
  valid.append('foto', new Blob([Buffer.from('/9j/2Q==', 'base64')], { type: 'image/jpeg' }), 'uji.jpg')
  const sebelum = await readdir(folderFoto)
  gagalStok = true
  const hasil = await panggil('/buyback', valid, true)
  gagalStok = false
  assert.equal(hasil.status, 500)
  assert.deepEqual(await readdir(folderFoto), sebelum)
})

test('tambah stok menerima foto dan memakai nama server', async () => {
  data = salin(awal)
  const form = new FormData()
  form.append('nama', 'Kalung foto')
  form.append('berat', '4')
  form.append('kadar', '22K')
  form.append('foto', new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], { type: 'image/png' }), 'klien.png')
  const res = await fetch(`${dasar.replace('/transaksi', '/stok')}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form,
  })
  assert.equal(res.status, 201)
  const hasil = await res.json()
  assert.equal(hasil.foto, data.stok.at(-1).foto_nama)
  assert.match(hasil.foto, /^[0-9a-f-]+\.png$/)
})
