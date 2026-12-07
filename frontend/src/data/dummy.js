// Semua data fiktif, tidak ada data asli toko atau pelanggan.
export const ringkasan = {
  saldoKas: 38450000,
  saldoKemarin: 35200000,

  penjualan: { total: 12750000, jumlah: 4, kemarin: 10900000 },
  buyback: { total: 3900000, jumlah: 2, kemarin: 4500000 },

  stok: {
    item: 128,
    gram: 412.5,
    baru: { item: 96, gram: 318.2 },
    lama: { item: 32, gram: 94.3 }, // hasil olahan buyback
  },
};
// Arus kas 14 hari terakhir, dalam juta rupiah: [uang masuk, uang keluar].
// Hari terakhir sengaja sama dengan angka di kartu Dashboard.
const harianJuta = [
  [8.2, 2.1],
  [9.5, 3.4],
  [6.8, 1.9],
  [11.2, 4.6],
  [10.4, 2.8],
  [7.9, 3.1],
  [13.6, 5.2],
  [9.1, 2.4],
  [10.8, 3.9],
  [8.6, 2.2],
  [12.3, 4.1],
  [7.4, 1.8],
  [10.9, 4.5],
  [12.75, 3.9],
];

export const arusKas = harianJuta.map(([masuk, keluar], i) => {
  const tgl = new Date();
  tgl.setDate(tgl.getDate() - (harianJuta.length - 1 - i));
  return {
    label: tgl.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
    masuk: Math.round(masuk * 1_000_000),
    keluar: Math.round(keluar * 1_000_000),
    bersih: Math.round((masuk - keluar) * 1_000_000),
  };
});
// Stok awal fiktif. Dipakai saat localStorage masih kosong.
const buatAwal = (n, nama, kategori, berat, kadar) => ({
  id: `awal-${n}`,
  kode: `CA-${String(n).padStart(4, "0")}`,
  nama,
  kategori, // 'baru' | 'lama'
  berat,
  kadar,
  status: "tersedia",
  sumber: kategori === "baru" ? "pabrik" : "buyback",
  waktuMasuk: new Date().toISOString(),
});

export const stokAwal = [
  buatAwal(1, "Cincin polos", "baru", 2.5, "17K"),
  buatAwal(2, "Cincin permata", "baru", 3.2, "17K"),
  buatAwal(3, "Kalung rantai", "baru", 8.4, "22K"),
  buatAwal(4, "Gelang rantai", "baru", 10.1, "22K"),
  buatAwal(5, "Anting bulat", "baru", 1.8, "17K"),
  buatAwal(6, "Liontin hati", "baru", 1.2, "17K"),
  buatAwal(7, "Gelang bangle", "lama", 12.6, "22K"),
  buatAwal(8, "Kalung rantai", "lama", 6.9, "17K"),
  buatAwal(9, "Cincin polos", "lama", 2.1, "17K"),
  buatAwal(10, "Anting kait", "lama", 1.5, "16K"),
];
