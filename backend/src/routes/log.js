import { Router } from 'express'
import { query } from '../db.js'
import { wajibLogin } from '../middleware/auth.js'
import { petaLog } from '../utils/mapper.js'

export const rutLog = Router()
rutLog.use(wajibLogin)

rutLog.get('/', async (req, res) => {
  const batas = Math.min(Math.max(Number.parseInt(String(req.query.limit), 10) || 500, 1), 500)
  const { rows } = await query('SELECT * FROM log_aktivitas ORDER BY waktu DESC, id LIMIT $1', [batas])
  res.json(rows.map(petaLog))
})