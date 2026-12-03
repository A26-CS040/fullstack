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
  const kirimFoto = async (jalur, body, foto, metode = 'POST') => {
    if (!foto && metode === 'POST') return kirim(jalur, body)
    const form = new FormData()
    if (foto) form.append('foto', foto)
    Object.entries(body).forEach(([k, v]) => { if (v !== undefined && v !== null) form.append(k, String(v)) })
    const hasil = await (metode === 'PUT' ? api.put(jalur, form) : api.upload(jalur, form))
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
    tambahPenjualan: (body) => kirim('/transaksi/penjualan-batch', body),
    tambahBuyback: (body, foto) => kirimFoto('/transaksi/buyback', body, foto),
    tambahKas: (body) => kirim('/transaksi/kas', body),
    tambahStok: (body, foto) => kirimFoto('/stok', body, foto),
    editStok: (id, body, foto) => kirimFoto(`/stok/${encodeURIComponent(id)}`, body, foto, 'PUT'),
    isiDataContoh: () => kirim('/demo/isi-contoh'),
    resetData: () => kirim('/demo/reset'),
  }

  return <Ctx.Provider value={nilai}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTransaksi = () => useContext(Ctx)