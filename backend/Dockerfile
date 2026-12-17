# Tahap 1: Install dependencies production
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# Tahap 2: Jalankan aplikasi
FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY src ./src
COPY scripts ./scripts
COPY sql ./sql

# Folder untuk foto stok. Mount volume Railway di sini agar foto tidak hilang saat redeploy.
RUN mkdir -p uploads && chown node:node uploads

USER node
EXPOSE 3000

CMD ["node", "src/server.js"]
