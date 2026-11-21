import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { query } from '../db.js'
import { config } from '../config.js'
import { wajibLogin } from '../middleware/auth.js'
import { ErrorHttp } from '../utils/errors.js'
import { petaPengguna } from '../utils/mapper.js'

export const rutAuth = Router()

// Hash palsu: agar lama respons tetap mirip walau nama pengguna tidak ada
const HASH_PALSU = bcrypt.hashSync('bukan-kata-sandi-asli', 10)

rutAuth.post('/masuk', async (req, res) => {
  const username = String(req.body?.username ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')
  if (!username || !password) {
    throw new ErrorHttp(400, 'Nama pengguna dan kata sandi wajib diisi.')
  }

  const { rows } = await query('SELECT * FROM pengguna WHERE username = $1', [username])
  const user = rows[0]
  const cocok = await bcrypt.compare(password, user?.password_hash ?? HASH_PALSU)

  // Pesan sama untuk "pengguna tidak ada" dan "kata sandi salah"
  if (!user || !cocok) throw new ErrorHttp(401, 'Nama pengguna atau kata sandi salah.')

  const token = jwt.sign(
    { username: user.username, nama: user.nama, peran: user.peran },
    config.jwtSecret,
    { subject: String(user.id), expiresIn: config.jwtExpires },
  )
  res.json({ token, user: petaPengguna(user) })
})

// Mengecek token masih berlaku (dipakai frontend saat halaman dimuat ulang)
rutAuth.get('/saya', wajibLogin, (req, res) => {
  res.json({ user: req.user })
})