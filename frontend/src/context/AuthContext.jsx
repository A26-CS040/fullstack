import { createContext, useContext, useEffect, useState } from 'react'
import { api, ambilToken, simpanToken } from '../api'

const Ctx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // true selama token tersimpan sedang diperiksa ke server
  const [memuat, setMemuat] = useState(() => Boolean(ambilToken()))

  // Saat halaman dimuat ulang: cek token tersimpan masih berlaku
  useEffect(() => {
    if (!ambilToken()) return
    let batal = false
    api
      .get('/auth/saya')
      .then((d) => {
        if (!batal) setUser(d.user)
      })
      .catch(() => {
        /* 401 ditangani listener "sesi-habis"; error lain: tetap di halaman masuk */
      })
      .finally(() => {
        if (!batal) setMemuat(false)
      })
    return () => {
      batal = true
    }
  }, [])

  // Server menolak token (kedaluwarsa atau tidak valid)
  useEffect(() => {
    const habis = () => {
      simpanToken(null)
      setUser(null)
    }
    window.addEventListener('sesi-habis', habis)
    return () => window.removeEventListener('sesi-habis', habis)
  }, [])

  // Melempar ApiError jika gagal (pesannya dipakai halaman Masuk)
  const masuk = async (username, password) => {
    const d = await api.post('/auth/masuk', { username, password })
    simpanToken(d.token)
    setUser(d.user)
  }

  const keluar = () => {
    simpanToken(null)
    setUser(null)
  }

  return <Ctx.Provider value={{ user, memuat, masuk, keluar }}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(Ctx)