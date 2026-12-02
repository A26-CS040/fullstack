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
    body: body ? JSON.stringify(body) : undefined,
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
  cek('Reset data awal berhasil', reset.status === 200, reset.data)

  judul('Stok')
  const stok0 = (await api('GET', '/stok', { token: O })).data ?? []
  cek('Stok awal 10 item, semua tersedia', stok0.length === 10 && stok0.every((s) => s.status === 'tersedia'), stok0.length)
  cek('Tanpa token ditolak (401)', (await api('GET', '/stok')).status === 401)

  const tambah = await api('POST', '/stok', { token: O, body: { nama: 'Kalung uji', berat: 4.25, kadar: '22K' } })
    const tglKode = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }).replaceAll('-', '')
  cek('Tambah stok barang baru', tambah.status === 201 && tambah.data?.kategori === 'baru', tambah.data)
  cek('Kode stok baru memuat tanggal hari ini (WIB): CA-TANGGAL-0011', tambah.data?.kode === `CA-${tglKode}-0011`, tambah.data?.kode)
  cek(
    'Tambah stok dengan berat 0 ditolak',
    (await api('POST', '/stok', { token: O, body: { nama: 'X', berat: 0, kadar: '17K' } })).data?.kolom?.berat !== undefined,
  )
  await api('POST', '/demo/reset', { token: O }) // kembali bersih agar hitungan di bawah pasti

  judul('Penjualan')
  const cincin = stok0.find((s) => s.nama === 'Cincin polos' && s.kategori === 'baru') // 2,5 g
  const jual = await api('POST', '/transaksi/penjualan', {
    token: O,
    body: { stokId: cincin.id, harga: 1000000, ongkos: 100000 },
  })
  cek('Penjualan 2,5 g: 2.500.000 + ongkos 250.000 = 2.750.000', jual.status === 201 && jual.data?.total === 2750000, jual.data)
  const stok1 = (await api('GET', '/stok', { token: O })).data
  cek('Item yang dijual berubah jadi terjual', stok1.find((s) => s.id === cincin.id)?.status === 'terjual')
  cek('Jual item yang sama lagi ditolak (409)', (await api('POST', '/transaksi/penjualan', { token: O, body: { stokId: cincin.id } })).status === 409)
  cek('Tanpa stokId ditolak', (await api('POST', '/transaksi/penjualan', { token: O, body: {} })).data?.kolom?.stokId !== undefined)
  cek('stokId bukan UUID ditolak', (await api('POST', '/transaksi/penjualan', { token: O, body: { stokId: 'bukan-uuid' } })).status === 400)
  cek(
    'stokId tidak ada di stok (404)',
    (await api('POST', '/transaksi/penjualan', { token: O, body: { stokId: '00000000-0000-4000-8000-000000000000' } })).status === 404,
  )

  judul('Buyback')
  const bb = (extra = {}) => ({
    nama: 'Gelang uji',
    beratTimbang: 3,
    kadar: '17K',
    hargaLama: 2050000,
    potonganPerGram: 20000,
    ...extra,
  })
  const b1 = await api('POST', '/transaksi/buyback', { token: O, body: bb() })
  cek('Buyback 3 g: 6.150.000 - potongan 60.000 = 6.090.000', b1.status === 201 && b1.data?.total === 6090000, b1.data)
  const b2 = await api('POST', '/transaksi/buyback', { token: O, body: bb({ potonganTambahan: 100000 }) })
  cek('Buyback dengan potongan tambahan 100.000 = 5.990.000', b2.data?.total === 5990000, b2.data)
  const stok2 = (await api('GET', '/stok', { token: O })).data
  const dariBuyback = stok2.filter((s) => s.sumber === 'buyback' && !s.stokAwal)
  cek(
    'Buyback menambah 2 item stok lama seberat 3 g',
    stok2.length === 12 && dariBuyback.length === 2 && dariBuyback.every((s) => s.kategori === 'lama' && s.berat === 3),
    dariBuyback.length,
  )
  cek('Berat timbang 0 ditolak', (await api('POST', '/transaksi/buyback', { token: O, body: bb({ beratTimbang: 0 }) })).data?.kolom?.beratTimbang !== undefined)
  cek(
    'Total buyback minus ditolak',
    (await api('POST', '/transaksi/buyback', { token: O, body: bb({ potonganTambahan: 99999999 }) })).data?.kolom?.potonganTambahan !== undefined,
  )
  cek('Kadar tidak sah ditolak', (await api('POST', '/transaksi/buyback', { token: O, body: bb({ kadar: 'XX' }) })).data?.kolom?.kadar !== undefined)

  judul('Kas')
  const k1 = await api('POST', '/transaksi/kas', {
    token: O,
    body: { jenis: 'kas_keluar', kategoriKas: 'Operasional toko', nama: 'Beli plastik kemasan', total: 200000 },
  })
  cek('Kas keluar 200.000 tersimpan', k1.status === 201 && k1.data?.total === 200000, k1.data)
  cek(
    'Nominal kosong ditolak',
    (await api('POST', '/transaksi/kas', { token: O, body: { jenis: 'kas_masuk', kategoriKas: 'Lainnya', nama: 'x', total: '' } })).data?.kolom?.total !== undefined,
  )
  cek(
    'Kategori kas masuk dipakai di kas keluar ditolak',
    (await api('POST', '/transaksi/kas', { token: O, body: { jenis: 'kas_keluar', kategoriKas: 'Modal tambahan', nama: 'x', total: 1000 } })).data?.kolom?.kategoriKas !== undefined,
  )

  judul('Rekap harian (hitungan harus cocok dengan hitungan manual)')
  const r = (await api('GET', '/rekap', { token: O })).data
  cek('Uang masuk = penjualan 2.750.000', r?.masuk === 2750000, r?.masuk)
  cek('Uang keluar = 6.090.000 + 5.990.000 + 200.000 = 12.280.000', r?.keluar === 12280000, r?.keluar)
  cek('Saldo akhir = saldo awal + masuk - keluar', r?.saldoAkhir === r?.saldoAwal + r?.masuk - r?.keluar, r)
  cek('Jumlah transaksi per jenis benar', r?.penjualan.jumlah === 1 && r?.buyback.jumlah === 2 && r?.kasKeluar.jumlah === 1)
  cek(
    'Stok: awal 10, masuk 2, keluar 1, akhir 11',
    r?.stok.awal.item === 10 && r?.stok.masuk.item === 2 && r?.stok.keluar.item === 1 && r?.stok.akhir.item === 11,
    r?.stok,
  )
  cek('Stok awal + masuk - keluar = stok akhir (item)', r?.stok.awal.item + r?.stok.masuk.item - r?.stok.keluar.item === r?.stok.akhir.item)
  cek(
    'Stok awal + masuk - keluar = stok akhir (gram)',
    Math.round((r?.stok.awal.gram + r?.stok.masuk.gram - r?.stok.keluar.gram) * 100) === Math.round(r?.stok.akhir.gram * 100),
  )

  const kemarin = new Date(Date.parse(`${r.tanggal}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)
  const rk = (await api('GET', `/rekap?tanggal=${kemarin}`, { token: O })).data
  cek('Hari tanpa transaksi tampil nol, bukan error', rk?.masuk === 0 && rk?.keluar === 0 && rk?.transaksi.length === 0, rk)
  cek('Saldo awal hari ini = saldo akhir kemarin', r?.saldoAwal === rk?.saldoAkhir, [r?.saldoAwal, rk?.saldoAkhir])
  cek('Tanggal salah format ditolak', (await api('GET', '/rekap?tanggal=abc', { token: O })).status === 400)
  cek('Tanggal tidak ada di kalender ditolak', (await api('GET', '/rekap?tanggal=2026-02-31', { token: O })).status === 400)

  judul('Karyawan dan log aktivitas')
  cek('Karyawan ditolak reset data (403)', (await api('POST', '/demo/reset', { token: K })).status === 403)
  cek('Karyawan ditolak ubah pengaturan (403)', (await api('PUT', '/pengaturan', { token: K, body: {} })).status === 403)
  cek('Karyawan boleh melihat rekap', (await api('GET', '/rekap', { token: K })).status === 200)
  const kk = await api('POST', '/transaksi/kas', {
    token: K,
    body: { jenis: 'kas_keluar', kategoriKas: 'Gaji karyawan', nama: 'Uji karyawan', total: 1000 },
  })
  cek('Karyawan boleh mencatat kas', kk.status === 201, kk.data)
  const log = (await api('GET', '/log', { token: O })).data ?? []
  cek('Log terbaru mencatat nama karyawan', log[0]?.pengguna === 'Karyawan Toko' && log[0]?.aksi === 'Kas keluar', log[0])
  cek(
    'Log memuat Penjualan dan Buyback oleh owner',
    log.some((l) => l.aksi === 'Penjualan' && l.pengguna === 'Ilham Yasir') &&
      log.some((l) => l.aksi === 'Buyback' && l.pengguna === 'Ilham Yasir'),
  )
  const cari = (await api('GET', '/transaksi?q=plastik', { token: O })).data ?? []
  cek('Pencarian transaksi "plastik" menemukan 1 data', cari.length === 1 && cari[0].jenis === 'kas_keluar', cari.length)
  const hanyaJual = (await api('GET', '/transaksi?jenis=penjualan', { token: O })).data ?? []
  cek('Filter jenis penjualan menemukan 1 data', hanyaJual.length === 1, hanyaJual.length)

  judul('Data contoh dan grafik')
  cek('Isi contoh ditolak saat sudah ada transaksi (409)', (await api('POST', '/demo/isi-contoh', { token: O })).status === 409)
  await api('POST', '/demo/reset', { token: O })
  const contoh = await api('POST', '/demo/isi-contoh', { token: O })
  cek('Isi data contoh berhasil', contoh.status === 201, contoh.data)
  const arus = (await api('GET', '/rekap/arus-kas?hari=14', { token: O })).data ?? []
  cek('Arus kas 14 hari berisi 14 titik', arus.length === 14, arus.length)
  const akhirArus = arus.at(-1)
  cek('Hari ini: masuk 12.750.000, keluar 3.900.000', akhirArus?.masuk === 12750000 && akhirArus?.keluar === 3900000, akhirArus)
  cek('Arus kas 7 hari berisi 7 titik', ((await api('GET', '/rekap/arus-kas?hari=7', { token: O })).data ?? []).length === 7)
  cek('Arus kas hari=0 ditolak', (await api('GET', '/rekap/arus-kas?hari=0', { token: O })).status === 400)
  cek('Arus kas hari=abc ditolak', (await api('GET', '/rekap/arus-kas?hari=abc', { token: O })).status === 400)

  await api('POST', '/demo/reset', { token: O })
  console.log('\n(Data dikembalikan ke kondisi awal setelah pengujian.)')
} catch (err) {
  console.error('\nPengujian terhenti:', err.cause?.code === 'ECONNREFUSED' ? 'server tidak bisa dihubungi. Pastikan npm run dev menyala.' : err)
  process.exit(1)
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal.`)
process.exit(gagal > 0 ? 1 : 0)