import { ErrorHttp } from '../utils/errors.js'

export function tidakDitemukan(req, res) {
  res.status(404).json({ pesan: 'Alamat tidak ditemukan.' })
}

// Semua error berakhir di sini, jadi respons selalu berbentuk JSON yang konsisten
export function penangkapError(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof ErrorHttp) {
    return res.status(err.status).json({ pesan: err.message, kolom: err.kolom })
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ pesan: 'Format JSON tidak valid.' })
  }
  console.error(err)
  res.status(500).json({ pesan: 'Terjadi kesalahan pada server.' })
}