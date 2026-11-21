// `db` bisa berupa pool biasa atau klien di dalam transaksiDb
export const catatLog = (db, pengguna, aksi, detail = '') =>
  db.query('INSERT INTO log_aktivitas (pengguna, aksi, detail) VALUES ($1, $2, $3)', [
    pengguna,
    aksi,
    detail,
  ])