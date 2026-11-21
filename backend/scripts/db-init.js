import { readdir, readFile } from 'node:fs/promises'
import { pool } from '../src/db.js'

if (process.env.NODE_ENV === 'production') {
  console.error('Ditolak: skrip ini menghapus semua data dan tidak boleh dijalankan di production.')
  process.exit(1)
}

const folder = new URL('../sql/', import.meta.url)
const sql = await readFile(new URL('schema.sql', folder), 'utf8')
const migrasi = (await readdir(folder)).filter((n) => /^migrasi-.*\.sql$/.test(n)).sort()

try {
  await pool.query(sql)
  console.log('Skema database berhasil dibuat.')
  for (const nama of migrasi) {
    await pool.query(await readFile(new URL(nama, folder), 'utf8'))
    console.log(`Migrasi diterapkan: ${nama}`)
  }
} catch (err) {
  console.error('Gagal membuat skema:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}