// Isi di sini hanya mendeskripsikan fitur yang memang ada di aplikasi.
export const fitur = [
  {
    id: 'penjualan',
    judul: 'Penjualan',
    ringkas: 'Total dari berat, harga per kadar, dan ongkos bikin',
    teks: 'Pilih perhiasan dari stok. Total dihitung dari berat dan harga per gram sesuai kadar, ditambah ongkos bikin untuk barang baru. Harga dan ongkos per kadar diatur owner di menu Pengaturan.',
  },
  {
    id: 'buyback',
    judul: 'Buyback',
    ringkas: 'Potongan standar dan potongan tambahan otomatis',
    teks: 'Potongan standar per gram dan potongan tambahan untuk emas rusak atau bagian yang hilang. Berat yang kurang dari surat emas diberi peringatan.',
  },
  {
    id: 'stok',
    judul: 'Stok barang baru dan lama',
    ringkas: 'Berubah otomatis mengikuti transaksi',
    teks: 'Stok bertambah saat buyback dan berkurang saat penjualan. Perhiasan yang sudah terjual tidak bisa dijual dua kali. Setiap perhiasan punya kode berisi tanggal masuk.',
  },
  {
    id: 'kas',
    judul: 'Kas masuk dan kas keluar',
    ringkas: 'Modal, belanja stok, gaji, dan biaya toko',
    teks: 'Catat modal, belanja stok, gaji, dan biaya toko dengan kategori. Saldo kas ikut terhitung.',
  },
  {
    id: 'laporan',
    judul: 'Laporan harian otomatis',
    ringkas: 'Rekap saldo dan mutasi stok per tanggal',
    teks: 'Saldo awal, uang masuk, uang keluar, saldo akhir, dan mutasi stok untuk tiap tanggal.',
  },
  {
    id: 'cek-fisik',
    judul: 'Cek fisik',
    ringkas: 'Cocokkan perhiasan dan uang di laci dengan buku',
    teks: 'Hitung perhiasan di etalase dan uang di laci, lalu bandingkan dengan buku. Selisih tercatat beserta perhiasan yang tidak ditemukan.',
  },
  {
    id: 'penanda',
    judul: 'Penanda transaksi yang perlu diperiksa',
    ringkas: 'Harga atau potongan menyimpang ditandai (owner)',
    teks: 'Khusus owner. Harga atau potongan yang menyimpang dari standar, dan berat yang tidak cocok dengan surat emas, ditandai beserta alasannya.',
  },
  {
    id: 'riwayat',
    judul: 'Riwayat dan log aktivitas',
    ringkas: 'Cari transaksi, lihat siapa mengerjakan apa',
    teks: 'Semua transaksi bisa dicari dan disaring per jenis dan tanggal. Log mencatat siapa mengerjakan apa dan kapan.',
  },
]

export const tentang = [
  { href: '#cara-kerja', judul: 'Cara kerja', ringkas: 'Tiga langkah dari mencatat sampai mencocokkan' },
  { href: '#peran', judul: 'Peran pengguna', ringkas: 'Yang bisa dilakukan owner dan karyawan' },
  { href: '#tentang', judul: 'Tentang proyek', ringkas: 'Prototipe Capstone Asah 2026' },
]