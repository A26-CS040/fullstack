import bcrypt from 'bcryptjs'
import { pool } from '../src/db.js'

const sandiOwner = process.env.SEED_OWNER_PASSWORD
const sandiKaryawan = process.env.SEED_KARYAWAN_PASSWORD
if (!sandiOwner || !sandiKaryawan) {
  console.error('Isi SEED_OWNER_PASSWORD dan SEED_KARYAWAN_PASSWORD di file .env')
  process.exit(1)
}

const pengguna = [
  ['owner', sandiOwner, 'Ilham Yasir', 'owner'],
  ['karyawan', sandiKaryawan, 'Karyawan Toko', 'karyawan'],
]

// Stok awal fiktif (sama dengan data di frontend)
const stokAwal = [
  ['Cincin polos', 'baru', 2.5, '17K'],
  ['Cincin permata', 'baru', 3.2, '17K'],
  ['Kalung rantai', 'baru', 8.4, '22K'],
  ['Gelang rantai', 'baru', 10.1, '22K'],
  ['Anting bulat', 'baru', 1.8, '17K'],
  ['Liontin hati', 'baru', 1.2, '17K'],
  ['Gelang bangle', 'lama', 12.6, '22K'],
  ['Kalung rantai', 'lama', 6.9, '17K'],
  ['Cincin polos', 'lama', 2.1, '17K'],
  ['Anting kait', 'lama', 1.5, '16K'],
]

try {
  for (const [username, sandi, nama, peran] of pengguna) {
    const hash = await bcrypt.hash(sandi, 10) // kata sandi disimpan dalam bentuk acak
    await pool.query(
      `INSERT INTO pengguna (username, password_hash, nama, peran)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO UPDATE
         SET password_hash = EXCLUDED.password_hash, nama = EXCLUDED.nama, peran = EXCLUDED.peran`,
      [username, hash, nama, peran],
    )
  }

  const { rows } = await pool.query('SELECT count(*)::int AS n FROM stok WHERE stok_awal')
  if (rows[0].n === 0) {
    for (const [nama, kategori, berat, kadar] of stokAwal) {
      await pool.query(
        `INSERT INTO stok (nama, kategori, berat, kadar, sumber, stok_awal, waktu_masuk)
         VALUES ($1, $2, $3, $4, $5, TRUE, '2000-01-01')`,
        [nama, kategori, berat, kadar, kategori === 'baru' ? 'pabrik' : 'buyback'],
      )
    }
  }

  console.log('Data awal siap: 2 akun (owner, karyawan) dan stok awal.')
} catch (err) {
  console.error('Gagal mengisi data awal:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}