// Memastikan teks tanggal berbentuk YYYY-MM-DD dan benar-benar ada (menolak 2026-02-31)
export function tanggalValid(teks) {
  if (typeof teks !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(teks)) return false
  const d = new Date(`${teks}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === teks
}