import { ErrorHttp } from './errors.js'
import { keAngka } from './validasi.js'

const MAKS_UANG = 1_000_000_000_000
const MAKS_BERAT = 100_000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const kosong = (v) => v === undefined || v === null || v === ''

export class Pemeriksa {
  kolom = {}

  salah(kunci, pesan) {
    if (!this.kolom[kunci]) this.kolom[kunci] = pesan
  }

  teks(nilai, kunci, pesan, { wajib = true, maks = 120 } = {}) {
    if (kosong(nilai)) {
      if (wajib) this.salah(kunci, pesan)
      return ''
    }
    if (typeof nilai !== 'string') {
      this.salah(kunci, pesan || 'Isi tidak valid.')
      return ''
    }
    const s = nilai.trim()
    if (!s) {
      if (wajib) this.salah(kunci, pesan)
      return ''
    }
    if (s.length > maks) {
      this.salah(kunci, `Maksimal ${maks} karakter.`)
      return ''
    }
    return s
  }

  // Rupiah utuh. min=1 artinya harus lebih dari 0.
  uang(nilai, kunci, pesan, { min = 1, opsional = false } = {}) {
    if (opsional && kosong(nilai)) return 0
    const n = keAngka(nilai)
    if (!Number.isFinite(n) || n < min || n > MAKS_UANG) {
      this.salah(kunci, pesan)
      return 0
    }
    return Math.round(n)
  }

  // Sama seperti uang(), tapi mengembalikan null jika tidak diisi (dipakai nilai bawaan)
  uangAtauNull(nilai, kunci, pesan, { min = 1 } = {}) {
    return kosong(nilai) ? null : this.uang(nilai, kunci, pesan, { min })
  }

  // Gram, dibulatkan ke 2 desimal
  berat(nilai, kunci, pesan, { opsional = false } = {}) {
    if (opsional && (kosong(nilai) || keAngka(nilai) === 0)) return 0
    const n = keAngka(nilai)
    const b = Math.round(n * 100) / 100
    if (!Number.isFinite(n) || !(b > 0) || b > MAKS_BERAT) {
      this.salah(kunci, pesan)
      return 0
    }
    return b
  }

  pilihan(nilai, kunci, daftar, pesan) {
    if (!daftar.includes(nilai)) {
      this.salah(kunci, pesan)
      return null
    }
    return nilai
  }

  uuid(nilai, kunci, pesan) {
    if (typeof nilai !== 'string' || !UUID.test(nilai)) {
      this.salah(kunci, pesan)
      return null
    }
    return nilai
  }

  selesai() {
    if (Object.keys(this.kolom).length > 0) {
      throw new ErrorHttp(400, 'Data tidak valid.', this.kolom)
    }
  }
}