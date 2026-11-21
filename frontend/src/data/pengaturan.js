// Semua angka di sini DUMMY dan bisa berubah mengikuti pasar.
// Nanti dipindah ke halaman Pengaturan supaya owner bisa mengubahnya sendiri.
export const pengaturan = {
    pengguna: { nama: 'Ilham Yasir', peran: 'Owner' },
  kategoriKasMasuk: ['Modal tambahan', 'Setoran pemilik', 'Lainnya'],
  kategoriKasKeluar: [
    'Belanja stok ke pabrik',
    'Gaji karyawan',
    'Listrik dan air',
    'Operasional toko',
    'Lainnya',
  ],
    saldoAwal: 25000000,
  potonganBuybackPerGram: 20000, // dari info Arsila
  hargaPerGram: { baru: 2150000, lama: 2050000 },
  ongkosBikinPerGram: 150000, // hanya barang baru (angka asumsi, perlu dikonfirmasi)
  kadar: ['16K', '17K', '22K', '24K'],
}
