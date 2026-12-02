import 'dotenv/config'

const BASE = process.env.API_URL ?? 'http://localhost:3000/api'
if (!BASE.includes('localhost') && process.env.PAKSA !== 'ya') {
  console.error('Skrip ini menghapus data. Hanya boleh dijalankan ke server lokal.')
  process.exit(1)
}

let lulus = 0
let gagal = 0
function cek(nama, kondisi, info) {
  if (kondisi) {
    lulus++
    console.log(`  LULUS  ${nama}`)
  } else {
    gagal++
    console.log(`  GAGAL  ${nama}${info !== undefined ? '  -> ' + JSON.stringify(info) : ''}`)
  }
}

async function api(metode, jalur, { token, body } = {}) {
  const res = await fetch(BASE + jalur, {
    method: metode,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    /* tanpa isi */
  }
  return { status: res.status, data }
}

const judul = (t) => console.log(`\n${t}`)

try {
  judul('Persiapan')
  const lo = await api('POST', '/auth/masuk', {
    body: { username: 'owner', password: process.env.SEED_OWNER_PASSWORD },
  })
  const lk = await api('POST', '/auth/masuk', {
    body: { username: 'karyawan', password: process.env.SEED_KARYAWAN_PASSWORD },
  })
  cek('Login owner dan karyawan berhasil', lo.status === 200 && lk.status === 200, [lo.status, lk.status])
  const O = lo.data?.token
  const K = lk.data?.token
    const reset = await api('POST', '/demo/reset', { token: O })
  if (reset.status !== 200) {
    console.error(`\nReset data gagal (${reset.status}): ${reset.data?.pesan}`)
    console.error('Pengujian dihentikan agar tidak mengotori data. Periksa ALLOW_DEMO_TOOLS=true di .env, lalu restart backend.')
    process.exit(1)
  }
  cek('Reset data awal berhasil', true)

  const set = (await api('GET', '/pengaturan', { token: O })).data
  const stok = (await api('GET', '/stok', { token: O })).data
  const baru = stok.filter((s) => s.kategori === 'baru' && s.status === 'tersedia')
  if (!(set.potonganBuybackPerGram > 0)) console.log('  (peringatan: potongan standar 0, uji potongan rendah dilewati)')

  judul('Membuat transaksi uji (berpatokan pada pengaturan harga saat ini)')
  const jual = (stokId, harga) =>
    api('POST', '/transaksi/penjualan', {
      token: O,
      body: { stokId, harga, ongkos: set.ongkosBikinPerGram },
    })
  const bb = (extra) => ({
    nama: 'Gelang uji', beratTimbang: 3, beratSurat: 3, kadar: '17K', kondisi: 'baik',
    hargaLama: set.hargaPerGram.lama, potonganPerGram: set.potonganBuybackPerGram, ...extra,
  })
  const buyback = (extra) => api('POST', '/transaksi/buyback', { token: O, body: bb(extra) })

  const jNormal = await jual(baru[0].id, set.hargaPerGram.baru)
  const jDiskon = await jual(baru[1].id, Math.round(set.hargaPerGram.baru * 0.7))
  const bNormal = await buyback({})
  const bRendah = await buyback({ potonganPerGram: Math.floor(set.potonganBuybackPerGram / 4) })
  const bKurang = await buyback({ beratSurat: 5 })
  const bLebih = await buyback({ beratSurat: 2 })
  const bHarga = await buyback({ hargaLama: Math.round(set.hargaPerGram.lama * 1.2) })
  const semua = [jNormal, jDiskon, bNormal, bRendah, bKurang, bLebih, bHarga]
  cek('Ketujuh transaksi uji tersimpan', semua.every((x) => x.status === 201), semua.map((x) => x.status))

  judul('Penanda berbasis aturan')
  const a = await api('GET', '/analitik/transaksi', { token: O })
  cek('Endpoint analitik menjawab 200', a.status === 200, a.data)
  const hasil = a.data?.hasil ?? []
  const kode = (resp) => (hasil.find((h) => h.transaksiId === resp.data?.id)?.aturan ?? []).map((x) => x.kode)

  cek('Penjualan harga standar: tanpa penanda aturan', kode(jNormal).length === 0, kode(jNormal))
  cek('Penjualan diskon 30%: HARGA_JUAL', kode(jDiskon).includes('HARGA_JUAL'), kode(jDiskon))
  cek('Buyback standar: tanpa penanda aturan', kode(bNormal).length === 0, kode(bNormal))
  cek('Buyback potongan seperempat standar: POTONGAN_RENDAH', kode(bRendah).includes('POTONGAN_RENDAH'), kode(bRendah))
  cek('Buyback berat kurang tanpa potongan tambahan: BERAT_KURANG', kode(bKurang).includes('BERAT_KURANG'), kode(bKurang))
  cek('Buyback berat lebih dari surat: BERAT_LEBIH', kode(bLebih).includes('BERAT_LEBIH'), kode(bLebih))
  cek('Buyback harga lama 20% di atas standar: HARGA_BUYBACK', kode(bHarga).includes('HARGA_BUYBACK'), kode(bHarga))
  cek(
    'Ringkasan: 7 diperiksa, minimal 5 perlu diperiksa',
    a.data?.ringkasan.diperiksa === 7 && a.data?.ringkasan.perluDiperiksa >= 5,
    a.data?.ringkasan,
  )
  cek('Pesan aturan berbahasa Indonesia dan tidak kosong', hasil.every((h) => h.aturan.every((x) => x.pesan.length > 10)))

  judul('Layanan model')
  const m = a.data?.model
  if (m?.tersedia) {
    console.log(`  (info) model aktif: ${m.versi}`)
    cek('Setiap transaksi punya skor model berupa angka', hasil.every((h) => typeof h.skorModel === 'number'))
    cek('anomaliModel bernilai true atau false', hasil.every((h) => typeof h.anomaliModel === 'boolean'))
  } else {
    console.log(`  (info) model TIDAK aktif: ${m?.pesan}`)
    cek('Tanpa model, skorModel kosong tetapi penanda aturan tetap jalan', hasil.every((h) => h.skorModel === null))
    cek('Pesan alasan model tidak tersedia terisi', typeof m?.pesan === 'string' && m.pesan.length > 0)
  }

  judul('Hak akses dan input salah')
  cek('Karyawan ditolak (403)', (await api('GET', '/analitik/transaksi', { token: K })).status === 403)
  cek('Tanpa token ditolak (401)', (await api('GET', '/analitik/transaksi')).status === 401)
  cek('Format tanggal salah ditolak', (await api('GET', '/analitik/transaksi?tanggal=abc', { token: O })).status === 400)
  const kemarin = new Date(Date.parse(`${a.data.tanggal}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)
  const k = (await api('GET', `/analitik/transaksi?tanggal=${kemarin}`, { token: O })).data
  cek('Hari tanpa transaksi: hasil kosong, bukan error', k?.hasil.length === 0 && k?.ringkasan.perluDiperiksa === 0, k)

  await api('POST', '/demo/reset', { token: O })
  console.log('\n(Data dikembalikan ke kondisi awal setelah pengujian.)')
} catch (err) {
  console.error('\nPengujian terhenti:', err.cause?.code === 'ECONNREFUSED' ? 'server tidak bisa dihubungi. Pastikan npm run dev menyala.' : err)
  process.exit(1)
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal.`)
process.exit(gagal > 0 ? 1 : 0)