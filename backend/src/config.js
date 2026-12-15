import 'dotenv/config'

// Server menolak berjalan jika rahasia belum diisi (lebih aman daripada diam-diam memakai nilai lemah)
for (const kunci of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[kunci]) {
    console.error(`Variabel ${kunci} belum diisi di file .env`)
    process.exit(1)
  }
}
if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET terlalu pendek (minimal 32 karakter). Buat dengan perintah di panduan.')
  process.exit(1)
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpires: process.env.JWT_EXPIRES || '12h',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  demoTools: process.env.ALLOW_DEMO_TOOLS === 'true',
  // Layanan model (opsional). Jika AI_URL kosong, hanya penanda berbasis aturan yang dipakai.
  aiUrl: (process.env.AI_URL || '').replace(/\/+$/, ''),
  aiKey: process.env.AI_API_KEY || '',
  ragUrl: (process.env.RAG_API_URL || '').replace(/\/+$/, ''),
  ragKey: process.env.RAG_API_KEY || '',
}