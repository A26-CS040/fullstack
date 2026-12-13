import axios from 'axios'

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
    res = await axios({
      url: BASE + jalur,
      method: metode,
      headers: {
        ...(!isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      data: body,
      responseType: 'text',
      transformResponse: [(text) => {
        try { return JSON.parse(text) } catch { return null }
      }],
      validateStatus: () => true,
    })
  } catch {
    throw new ApiError(0, 'Server tidak dapat dihubungi. Pastikan backend sudah menyala.')
  }

  if (res.status < 200 || res.status >= 300) {
    // Token ditolak server -> sesi berakhir, aplikasi kembali ke halaman masuk
    if (res.status === 401 && token) window.dispatchEvent(new Event('sesi-habis'))
    throw new ApiError(res.status, res.data?.pesan ?? 'Terjadi kesalahan pada server.', res.data?.kolom)
  }
  return res.data
}

export const api = {
  get: (jalur) => minta('GET', jalur),
  post: (jalur, body) => minta('POST', jalur, body ?? {}),
  put: (jalur, body) => minta('PUT', jalur, body),
  upload: (jalur, body) => minta('POST', jalur, body),
  foto: async (nama) => {
    const token = ambilToken()
    const res = await axios.get(`${BASE}/foto/${encodeURIComponent(nama)}`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: 'blob',
      validateStatus: () => true,
    })
    if (res.status < 200 || res.status >= 300) throw new Error('Foto tidak dapat dimuat.')
    return URL.createObjectURL(res.data)
  },
}