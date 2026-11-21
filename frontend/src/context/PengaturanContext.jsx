import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from './AuthContext'
import { pengaturan as bawaan } from '../data/pengaturan'

const Ctx = createContext(null)

export function PengaturanProvider({ children }) {
  const { user } = useAuth()
  const [data, setData] = useState({ untuk: null, nilai: null })
  const [galat, setGalat] = useState({ untuk: null, pesan: '' })
  const [percobaan, setPercobaan] = useState(0)

  useEffect(() => {
    if (!user) return
    let batal = false
    api
      .get('/pengaturan')
      .then((nilai) => {
        if (!batal) setData({ untuk: user.id, nilai })
      })
      .catch((e) => {
        if (!batal) setGalat({ untuk: user.id, pesan: e.message })
      })
    return () => {
      batal = true
    }
  }, [user, percobaan])

  const siap = Boolean(user) && data.untuk === user.id
  const galatTampil = user && !siap && galat.untuk === user.id ? galat.pesan : ''

  // Daftar pilihan (kadar, kategori kas) tetap dari data/pengaturan.js; angka dari server
  const pengaturan = { ...bawaan, ...(siap ? data.nilai : {}) }

  const simpanPengaturan = async (baru) => {
    const nilai = await api.put('/pengaturan', baru)
    setData({ untuk: user.id, nilai })
    return nilai
  }

  const cobaLagi = () => {
    setGalat({ untuk: null, pesan: '' })
    setPercobaan((n) => n + 1)
  }

  return (
    <Ctx.Provider value={{ pengaturan, siap, galat: galatTampil, simpanPengaturan, cobaLagi }}>
      {children}
    </Ctx.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const usePengaturan = () => useContext(Ctx)