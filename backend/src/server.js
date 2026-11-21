import { app } from './app.js'
import { config } from './config.js'
import { pool } from './db.js'

const server = app.listen(config.port, () => {
  console.log(`Server berjalan di http://localhost:${config.port}`)
})

// Berhenti dengan rapi saat dimatikan (Ctrl+C)
const tutup = () => server.close(() => pool.end().then(() => process.exit(0)))
process.on('SIGINT', tutup)
process.on('SIGTERM', tutup)