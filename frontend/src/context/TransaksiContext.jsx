import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from './AuthContext'

const Ctx = createContext(null)

async function ambilSemua() {
  const [daftar, stok, log] = await Promise.all([
    api.get('/transaksi?limit=5000'),
    api.get('/stok'),
    api.get('/log'),
  ])
  return { daftar, stok, log }
}

export function TransaksiProvider({ children }) {
  const { user } = useAuth()
  const [data, setData] = useState({ untuk: null, daftar: [], stok: [], log: [] })
  const [galat, setGalat] = useState({ untuk: null, pesan: '' })
  // Naik 1 setiap data berubah; komponen yang memuat rekap ikut memuat ulang
  const [versi, setVersi] = useState(0)
  const [percobaan, setPercobaan] = useState(0)

  useEffect(() => {
    if (!user) return
    let batal = false
    ambilSemua()
      .then((d) => {
        if (!batal) setData({ untuk: user.id, ...d })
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

  // Tidak pernah melempar error: perubahan sudah tersimpan di server
  const muatUlang = async () => {
    try {
      const d = await ambilSemua()
      setData({ untuk: user.id, ...d })
    } catch {
      /* data diperbarui saat halaman dimuat ulang */
    }
    setVersi((v) => v + 1)
  }

  const cobaLagi = () => {
    setGalat({ untuk: null, pesan: '' })
    setPercobaan((n) => n + 1)
  }

  const kirim = async (jalur, body) => {
    const hasil = await api.post(jalur, body)
    await muatUlang()
    return hasil
  }

  const nilai = {
    daftar: siap ? data.daftar : [],
    stok: siap ? data.stok : [],
    log: siap ? data.log : [],
    siap,
    galat: galatTampil,
    versi,
    muatUlang,
    cobaLagi,
    tambahPenjualan: (body) => kirim('/transaksi/penjualan', body),
    tambahBuyback: (body) => kirim('/transaksi/buyback', body),
    tambahKas: (body) => kirim('/transaksi/kas', body),
    tambahStok: (body) => kirim('/stok', body),
    isiDataContoh: () => kirim('/demo/isi-contoh'),
    resetData: () => kirim('/demo/reset'),
  }

  return <Ctx.Provider value={nilai}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTransaksi = () => useContext(Ctx)