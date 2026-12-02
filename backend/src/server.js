import { app } from './app.js'
import { config } from './config.js'
import { pool } from './db.js'

const server = app.listen(config.port)

server.once('listening', () => {
  console.log(`Server berjalan di http://localhost:${config.port}`)
  console.log(`Alat demo : ${config.demoTools ? 'AKTIF' : 'NONAKTIF'}`)
  console.log(`Layanan AI: ${config.aiUrl || '(tidak diatur)'}`)
})

server.once('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} sudah dipakai proses lain (kemungkinan server lama).`)
    console.error('Cari dengan: netstat -ano | findstr :' + config.port)
    console.error('Matikan dengan: taskkill /PID <PID> /F')
  } else {
    console.error('Server gagal berjalan:', err.message)
  }
  process.exit(1)
})

// Berhenti dengan rapi saat dimatikan (Ctrl+C)
const tutup = () => server.close(() => pool.end().then(() => process.exit(0)))
process.on('SIGINT', tutup)
process.on('SIGTERM', tutup)