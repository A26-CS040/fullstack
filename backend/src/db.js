import pg from 'pg'
import { config } from './config.js'

// PostgreSQL mengirim BIGINT dan NUMERIC sebagai teks. Ubah jadi angka biasa.
pg.types.setTypeParser(20, (v) => Number(v))
pg.types.setTypeParser(1700, (v) => Number(v))

export const pool = new pg.Pool({ connectionString: config.databaseUrl })

pool.on('error', (err) => console.error('Koneksi database bermasalah:', err.message))

export const query = (teks, params) => pool.query(teks, params)

// Menjalankan beberapa query sebagai satu kesatuan:
// semuanya berhasil, atau semuanya dibatalkan jika ada satu yang gagal.
export async function transaksiDb(fungsi) {
  const klien = await pool.connect()
  try {
    await klien.query('BEGIN')
    const hasil = await fungsi(klien)
    await klien.query('COMMIT')
    return hasil
  } catch (err) {
    await klien.query('ROLLBACK')
    throw err
  } finally {
    klien.release()
  }
}