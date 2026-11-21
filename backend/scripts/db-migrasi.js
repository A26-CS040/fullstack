import { readdir, readFile } from 'node:fs/promises'
import { pool } from '../src/db.js'

const folder = new URL('../sql/', import.meta.url)
const berkas = (await readdir(folder)).filter((n) => /^migrasi-.*\.sql$/.test(n)).sort()

try {
  for (const nama of berkas) {
    await pool.query(await readFile(new URL(nama, folder), 'utf8'))
    console.log(`Migrasi diterapkan: ${nama}`)
  }
  if (berkas.length === 0) console.log('Tidak ada berkas migrasi.')
} catch (err) {
  console.error('Migrasi gagal:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}