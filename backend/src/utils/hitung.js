// Berat dihitung dalam satuan 0,01 gram (bilangan bulat) agar tidak kena selisih pecahan desimal.
// Hasil akhir selalu rupiah utuh.

export function hitungPenjualan({ berat, harga, ongkos, barangBaru }) {
  const centi = Math.round(berat * 100)
  const nilaiEmas = Math.round((centi * harga) / 100)
  const totalOngkos = barangBaru ? Math.round((centi * ongkos) / 100) : 0
  return { nilaiEmas, totalOngkos, total: nilaiEmas + totalOngkos }
}

export function hitungBuyback({ beratTimbang, hargaLama, potonganPerGram, potonganTambahan }) {
  const centi = Math.round(beratTimbang * 100)
  const nilaiEmas = Math.round((centi * hargaLama) / 100)
  const potonganStandar = Math.round((centi * potonganPerGram) / 100)
  return {
    nilaiEmas,
    potonganStandar,
    total: nilaiEmas - potonganStandar - potonganTambahan,
  }
}