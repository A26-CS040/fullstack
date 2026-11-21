// Contoh: 12750000 -> "Rp 12.750.000"
export const rupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(angka)

// Contoh: 412.5 -> "412,5 g"
export const gram = (angka) =>
  `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(angka)} g`

// Persentase perubahan dibanding sebelumnya. Contoh: (110, 100) -> 10
export const persenPerubahan = (sekarang, sebelumnya) =>
  sebelumnya === 0 ? 0 : ((sekarang - sebelumnya) / sebelumnya) * 100