export const petaPengguna = (r) => ({
  id: r.id,
  username: r.username,
  nama: r.nama,
  peran: r.peran,
})

export const petaPengaturan = (r) => ({
  saldoAwal: r.saldo_awal,
  potonganBuybackPerGram: r.potongan_buyback_per_gram,
  ongkosBikinPerGram: r.ongkos_bikin_per_gram,
  hargaPerGram: { baru: r.harga_baru, lama: r.harga_lama },
})

export const petaStok = (r) => ({
  id: r.id,
  kode: r.kode,
  nama: r.nama,
  kategori: r.kategori,
  berat: r.berat,
  kadar: r.kadar,
  status: r.status,
  sumber: r.sumber,
  stokAwal: r.stok_awal,
  waktuMasuk: r.waktu_masuk,
  waktuKeluar: r.waktu_keluar,
  transaksiId: r.transaksi_id,
  foto: r.foto_nama ?? null,
})

export const petaTransaksi = (r) => ({
  id: r.id,
  waktu: r.waktu,
  jenis: r.jenis,
  nama: r.nama,
  kategori: r.kategori,
  berat: r.berat,
  kadar: r.kadar,
  noSurat: r.no_surat,
  kategoriKas: r.kategori_kas,
  catatan: r.catatan,
  total: r.total,
  rincian: r.rincian,
  stokId: r.stok_id,
  kodeStok: r.kode_stok,
  metodePembayaran: r.metode_pembayaran ?? null,
  uangDiterima: r.uang_diterima ?? null,
})

export const petaLog = (r) => ({
  id: r.id,
  waktu: r.waktu,
  pengguna: r.pengguna,
  aksi: r.aksi,
  detail: r.detail,
})