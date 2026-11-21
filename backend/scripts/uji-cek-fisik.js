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
const siap = async (token) => (await api('GET', '/cek-fisik/siap', { token })).data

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
  cek('Reset data awal berhasil', reset.status === 200, reset.data)

  judul('Data untuk form')
  const awal = await siap(O)
  const rek = (await api('GET', '/rekap', { token: O })).data
  cek('Ada 10 perhiasan tersedia menurut sistem', awal?.stok?.length === 10, awal?.stok?.length)
  cek('Saldo sistem sama dengan saldo akhir pada rekap', awal?.saldoSistem === rek?.saldoAkhir, [awal?.saldoSistem, rek?.saldoAkhir])
  cek('Tanpa token ditolak (401)', (await api('GET', '/cek-fisik/siap')).status === 401)

  judul('Semua cocok')
  const semuaId = awal.stok.map((s) => s.id)
  const c1 = await api('POST', '/cek-fisik', {
    token: O,
    body: { kasFisik: awal.saldoSistem, saldoDilihat: awal.saldoSistem, diperiksa: semuaId, ada: semuaId, catatan: 'Cek pagi' },
  })
  cek(
    'Cek cocok tersimpan: selisih kas 0, tidak ada yang hilang',
    c1.status === 201 && c1.data?.cocok === true && c1.data?.selisihKas === 0 && c1.data?.hilangItem === 0,
    c1.data,
  )

  judul('Ada selisih')
  const hilangDua = awal.stok.slice(0, 2)
  const adaLain = awal.stok.slice(2).map((s) => s.id)
  const gramHilang = Math.round(hilangDua.reduce((a, s) => a + s.berat * 100, 0)) / 100
  const c2 = await api('POST', '/cek-fisik', {
    token: O,
    body: { kasFisik: awal.saldoSistem - 150000, saldoDilihat: awal.saldoSistem, diperiksa: semuaId, ada: adaLain },
  })
  cek('Cek dengan selisih tersimpan (201)', c2.status === 201, c2.data)
  cek(
    '2 perhiasan yang tidak dicentang tercatat hilang',
    c2.data?.hilangItem === 2 &&
      [...(c2.data?.hilang ?? [])].map((h) => h.id).sort().join() === hilangDua.map((s) => s.id).sort().join(),
    c2.data?.hilang,
  )
  cek('Berat yang hilang benar', c2.data?.hilangGram === gramHilang, [c2.data?.hilangGram, gramHilang])
  cek('Kas kurang 150.000 tercatat sebagai -150000', c2.data?.selisihKas === -150000, c2.data?.selisihKas)
  cek('Status tidak cocok', c2.data?.cocok === false)
  cek('Stok sistem 10 item, stok fisik 8 item', c2.data?.stokSistem.item === 10 && c2.data?.stokFisik.item === 8, c2.data)

  judul('Input salah')
  const dasar = { kasFisik: awal.saldoSistem, saldoDilihat: awal.saldoSistem, diperiksa: semuaId, ada: semuaId }
  const kirim = (ubah) => api('POST', '/cek-fisik', { token: O, body: { ...dasar, ...ubah } })
  cek('Uang di laci kosong ditolak', (await kirim({ kasFisik: '' })).data?.kolom?.kasFisik !== undefined)
  cek('Uang di laci minus ditolak', (await kirim({ kasFisik: -5 })).data?.kolom?.kasFisik !== undefined)
  cek('Uang di laci 0 diterima sebagai angka valid (selisih besar, tetap tersimpan)', (await kirim({ kasFisik: 0 })).status === 201)
  cek(
    'Item "ada" yang tidak termasuk daftar diperiksa ditolak',
    (await kirim({ ada: [...semuaId, '00000000-0000-4000-8000-000000000000'] })).status === 400,
  )
  cek('ID bukan UUID ditolak', (await kirim({ diperiksa: ['bukan-uuid'], ada: [] })).status === 400)
  cek('Daftar bukan array ditolak', (await kirim({ diperiksa: 'abc' })).status === 400)

  judul('Data berubah saat form terbuka')
  const s1 = await siap(O)
  await api('POST', '/transaksi/kas', {
    token: O,
    body: { jenis: 'kas_keluar', kategoriKas: 'Operasional toko', nama: 'Uji basi', total: 1000 },
  })
  const ids1 = s1.stok.map((s) => s.id)
  const basi1 = await api('POST', '/cek-fisik', {
    token: O,
    body: { kasFisik: s1.saldoSistem, saldoDilihat: s1.saldoSistem, diperiksa: ids1, ada: ids1 },
  })
  cek('Saldo berubah sejak form dibuka ditolak (409)', basi1.status === 409, basi1.data)

  const s2 = await siap(O)
  await api('POST', '/transaksi/penjualan', { token: O, body: { stokId: s2.stok[0].id } })
  const ids2 = s2.stok.map((s) => s.id)
  const basi2 = await api('POST', '/cek-fisik', {
    token: O,
    body: { kasFisik: s2.saldoSistem, saldoDilihat: s2.saldoSistem, diperiksa: ids2, ada: ids2 },
  })
  cek('Stok berubah sejak form dibuka ditolak (409)', basi2.status === 409, basi2.data)

  judul('Karyawan, riwayat, dan log')
  const s3 = await siap(K)
  const ids3 = s3.stok.map((s) => s.id)
  cek('Setelah 1 penjualan, stok tersedia tinggal 9', s3.stok.length === 9, s3.stok.length)
  const kk = await api('POST', '/cek-fisik', {
    token: K,
    body: { kasFisik: s3.saldoSistem, saldoDilihat: s3.saldoSistem, diperiksa: ids3, ada: ids3 },
  })
  cek('Karyawan boleh melakukan cek fisik', kk.status === 201 && kk.data?.oleh === 'Karyawan Toko', kk.data)

  const s4 = await siap(O)
  cek('Cek fisik tidak mengubah stok dan saldo', s4.stok.length === s3.stok.length && s4.saldoSistem === s3.saldoSistem)

  const riw = (await api('GET', '/cek-fisik', { token: O })).data ?? []
  cek('Riwayat berisi cek yang tersimpan, terbaru paling atas', riw.length >= 3 && riw[0].oleh === 'Karyawan Toko', riw.length)
  cek('Parameter limit=1 mengembalikan 1 data', ((await api('GET', '/cek-fisik?limit=1', { token: O })).data ?? []).length === 1)

  const log = (await api('GET', '/log', { token: O })).data ?? []
  cek('Log terbaru: Cek fisik oleh Karyawan Toko', log[0]?.aksi === 'Cek fisik' && log[0]?.pengguna === 'Karyawan Toko', log[0])
  cek(
    'Detail log menyebut kas cocok dan stok lengkap',
    log[0]?.detail.includes('Kas cocok') && log[0]?.detail.includes('stok lengkap'),
    log[0]?.detail,
  )

  judul('Reset')
  await api('POST', '/demo/reset', { token: O })
  const kosong = (await api('GET', '/cek-fisik', { token: O })).data ?? []
  cek('Reset data juga menghapus riwayat cek fisik', kosong.length === 0, kosong.length)

  console.log('\n(Data dikembalikan ke kondisi awal setelah pengujian.)')
} catch (err) {
  console.error('\nPengujian terhenti:', err.cause?.code === 'ECONNREFUSED' ? 'server tidak bisa dihubungi. Pastikan npm run dev menyala.' : err)
  process.exit(1)
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal.`)
process.exit(gagal > 0 ? 1 : 0)