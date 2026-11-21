export const ZONA = 'Asia/Jakarta'

// Tanggal hari ini menurut WIB, bentuk "2026-11-12"
export const hariIniWIB = () => new Date().toLocaleDateString('sv-SE', { timeZone: ZONA })

// Menggeser teks tanggal sebanyak n hari
export const geserTeks = (teks, n) => {
  const d = new Date(`${teks}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

// Teks tanggal -> tulisan Indonesia, mis. "Kamis, 12 November 2026"
export const labelTanggal = (teks, opsi) =>
  new Date(`${teks}T12:00:00Z`).toLocaleDateString('id-ID', { timeZone: 'UTC', ...opsi })

// Masih dipakai halaman Riwayat
export const keTeks = (tgl) => tgl.toLocaleDateString('sv-SE')
export const dariTeks = (teks) => new Date(`${teks}T00:00:00`)
export const tambahHari = (tgl, n) => {
  const d = new Date(tgl)
  d.setDate(d.getDate() + n)
  return d
}