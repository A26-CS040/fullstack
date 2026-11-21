const MAKS = 1_000_000_000_000 // batas wajar agar angka tidak meledak

// Mengubah input jadi angka. Kolom kosong, boolean, atau array dianggap NaN (tidak valid).
export function keAngka(v) {
  if (typeof v === 'number') return v
  if (typeof v === 'string' && v.trim() !== '') return Number(v)
  return NaN
}

export function validasiPengaturan(body) {
  const b = body ?? {}
  const n = {
    hargaBaru: keAngka(b.hargaPerGram?.baru),
    hargaLama: keAngka(b.hargaPerGram?.lama),
    potongan: keAngka(b.potonganBuybackPerGram),
    ongkos: keAngka(b.ongkosBikinPerGram),
    saldoAwal: keAngka(b.saldoAwal),
  }

  const wajar = (x) => Number.isFinite(x) && x <= MAKS
  const kolom = {}

  if (!(wajar(n.hargaBaru) && n.hargaBaru > 0)) kolom.hargaBaru = 'Harga harus lebih dari 0.'
  if (!(wajar(n.hargaLama) && n.hargaLama > 0)) kolom.hargaLama = 'Harga harus lebih dari 0.'

  if (!(wajar(n.potongan) && n.potongan >= 0)) {
    kolom.potongan = 'Isi dengan angka 0 atau lebih.'
  } else if (!kolom.hargaLama && n.potongan >= n.hargaLama) {
    kolom.potongan = 'Potongan harus lebih kecil dari harga barang lama.'
  }

  if (!(wajar(n.ongkos) && n.ongkos >= 0)) kolom.ongkos = 'Isi dengan angka 0 atau lebih.'
  if (!(wajar(n.saldoAwal) && n.saldoAwal >= 0)) kolom.saldoAwal = 'Isi dengan angka 0 atau lebih.'

  // Dibulatkan ke rupiah utuh
  const nilai = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.round(v)]))
  return { nilai, kolom }
}