import { readFile } from 'node:fs/promises'
import { pool } from '../src/db.js'

if (process.env.NODE_ENV === 'production') {
  console.error('Ditolak: skrip ini menghapus semua data dan tidak boleh dijalankan di production.')
  process.exit(1)
}

const sql = await readFile(new URL('../sql/schema.sql', import.meta.url), 'utf8')

try {
  await pool.query(sql)
  console.log('Skema database berhasil dibuat.')
} catch (err) {
  console.error('Gagal membuat skema:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}