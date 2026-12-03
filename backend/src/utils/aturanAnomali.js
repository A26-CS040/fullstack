import { rupiah } from './format.js'

// Ambang batas, bisa disesuaikan bersama owner
const BATAS_HARGA = 0.05 // selisih harga per gram dari harga standar: 5%
const BATAS_BERAT = 0.05 // selisih berat timbang dengan surat emas: 0,05 gram

const persen = (x) => `${(Math.abs(x) * 100).toFixed(1).replace('.', ',')}%`
const angka = Number.isFinite

// Mengembalikan daftar {kode, pesan}. Daftar kosong = tidak ada yang mencurigakan.
// Aturan dilewati jika datanya tidak ada (mis. transaksi data contoh).
export function periksaAturan(t, set) {
  const hasil = []
  const r = t.rincian ?? {}

  if (angka(r.totalHitung) && angka(r.totalAkhir) && r.totalAkhir !== r.totalHitung) {
    hasil.push({
      kode: 'HARGA_DISESUAIKAN',
      pesan: `Nilai akhir disesuaikan dari ${rupiah(r.totalHitung)} menjadi ${rupiah(r.totalAkhir)}. Periksa penyesuaian ini.`,
    })
  }

  if (t.jenis === 'penjualan' && angka(r.harga)) {
    const std = t.kategori === 'lama' ? set.hargaPerGram.lama : set.hargaPerGram.baru
    const sel = (r.harga - std) / std
    if (Math.abs(sel) > BATAS_HARGA) {
      hasil.push({
        kode: 'HARGA_JUAL',
        pesan: `Harga jual ${rupiah(r.harga)}/g ${sel < 0 ? 'lebih rendah' : 'lebih tinggi'} ${persen(sel)} dari harga standar ${rupiah(std)}/g.`,
      })
    }
  }

  if (t.jenis === 'buyback') {
    if (angka(r.potonganPerGram) && r.potonganPerGram < set.potonganBuybackPerGram) {
      hasil.push({
        kode: 'POTONGAN_RENDAH',
        pesan: `Potongan standar ${rupiah(r.potonganPerGram)}/g, di bawah standar ${rupiah(set.potonganBuybackPerGram)}/g.`,
      })
    }

    if (angka(r.hargaLama)) {
      const std = set.hargaPerGram.lama
      const sel = (r.hargaLama - std) / std
      if (Math.abs(sel) > BATAS_HARGA) {
        hasil.push({
          kode: 'HARGA_BUYBACK',
          pesan: `Harga barang lama ${rupiah(r.hargaLama)}/g ${sel < 0 ? 'lebih rendah' : 'lebih tinggi'} ${persen(sel)} dari harga standar ${rupiah(std)}/g.`,
        })
      }
    }

    if (angka(r.beratSurat) && r.beratSurat > 0 && angka(t.berat)) {
      const selisih = Math.round((r.beratSurat - t.berat) * 100) / 100
      if (selisih > BATAS_BERAT && !(r.potonganTambahan > 0)) {
        hasil.push({
          kode: 'BERAT_KURANG',
          pesan: `Berat timbang kurang ${selisih} g dari surat emas, tetapi tidak ada potongan tambahan.`,
        })
      }
      if (selisih < -BATAS_BERAT) {
        hasil.push({
          kode: 'BERAT_LEBIH',
          pesan: `Berat timbang lebih ${Math.abs(selisih)} g dari surat emas. Periksa timbangan atau surat.`,
        })
      }
    }
  }

  return hasil
}