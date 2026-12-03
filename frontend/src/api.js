// Alamat backend. Untuk server sungguhan, atur VITE_API_URL di file .env frontend.
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const KUNCI_TOKEN = 'cahaya-alam-token'

export class ApiError extends Error {
  constructor(status, pesan, kolom) {
    super(pesan)
    this.status = status // 0 = server tidak terjangkau
    this.kolom = kolom // pesan error per kolom dari server
  }
}

export const ambilToken = () => {
  try {
    return sessionStorage.getItem(KUNCI_TOKEN)
  } catch {
    return null
  }
}

export const simpanToken = (token) => {
  try {
    if (token) sessionStorage.setItem(KUNCI_TOKEN, token)
    else sessionStorage.removeItem(KUNCI_TOKEN)
  } catch {
    /* abaikan jika penyimpanan diblokir */
  }
}

async function minta(metode, jalur, body) {
  const token = ambilToken()

  const isForm = body instanceof FormData
  let res
  try {
    res = await fetch(BASE + jalur, {
      method: metode,
      headers: {
        ...(!isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? (isForm ? body : JSON.stringify(body)) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Server tidak dapat dihubungi. Pastikan backend sudah menyala.')
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    /* respons tanpa isi */
  }

  if (!res.ok) {
    // Token ditolak server -> sesi berakhir, aplikasi kembali ke halaman masuk
    if (res.status === 401 && token) window.dispatchEvent(new Event('sesi-habis'))
    throw new ApiError(res.status, data?.pesan ?? 'Terjadi kesalahan pada server.', data?.kolom)
  }
  return data
}

export const api = {
  get: (jalur) => minta('GET', jalur),
  post: (jalur, body) => minta('POST', jalur, body ?? {}),
  put: (jalur, body) => minta('PUT', jalur, body),
  upload: (jalur, body) => minta('POST', jalur, body),
  foto: async (nama) => {
    const token = ambilToken()
    const res = await fetch(`${BASE}/foto/${encodeURIComponent(nama)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Foto tidak dapat dimuat.')
    return URL.createObjectURL(await res.blob())
  },
}