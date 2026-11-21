import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { ErrorHttp } from '../utils/errors.js'

// Wajib membawa token: header  Authorization: Bearer <token>
export function wajibLogin(req, res, next) {
  const [skema, token] = (req.headers.authorization ?? '').split(' ')
  if (skema !== 'Bearer' || !token) return next(new ErrorHttp(401, 'Anda belum masuk.'))

  try {
    const data = jwt.verify(token, config.jwtSecret)
    req.user = {
      id: Number(data.sub),
      username: data.username,
      nama: data.nama,
      peran: data.peran,
    }
    next()
  } catch {
    next(new ErrorHttp(401, 'Sesi tidak valid atau sudah berakhir. Silakan masuk lagi.'))
  }
}

// Membatasi rute untuk peran tertentu
export const wajibPeran = (peran) => (req, res, next) =>
  req.user?.peran === peran
    ? next()
    : next(new ErrorHttp(403, 'Anda tidak punya izin untuk tindakan ini.'))