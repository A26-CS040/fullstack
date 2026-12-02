export const MAKS_DIGIT = 12

// "2.150.000" atau "Rp 2150000abc" -> "2150000" (hanya angka, tanpa nol di depan)
export const bersih = (teks) =>
  String(teks ?? '').replace(/\D/g, '').slice(0, MAKS_DIGIT).replace(/^0+(?=\d)/, '')

// "2150000" -> "2.150.000"
export const tampil = (digit) => {
  const d = bersih(digit)
  return d === '' ? '' : Number(d).toLocaleString('id-ID')
}

// Mengolah ketikan: mengembalikan angka baru dan jumlah angka di kiri kursor
export function olahKetikan(mentah, posisi, sekarang) {
  let digit = bersih(mentah)
  let kiri = mentah.slice(0, posisi).replace(/\D/g, '').length

  // Menghapus titik pemisah tidak mengubah angka. Anggap maksudnya menghapus angka di kirinya.
  if (digit === bersih(sekarang) && mentah.length < tampil(sekarang).length && kiri > 0) {
    digit = bersih(digit.slice(0, kiri - 1) + digit.slice(kiri))
    kiri -= 1
  }
  return { digit, kiri }
}