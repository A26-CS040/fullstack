import { createContext, useContext, useEffect, useState } from 'react'

const Ctx = createContext(null)
const KUNCI = 'cahaya-alam-tema'

// Pilihan tersimpan dipakai dulu. Jika belum pernah memilih, ikuti pengaturan sistem.
function bacaAwal() {
  try {
    const t = localStorage.getItem(KUNCI)
    if (t === 'terang' || t === 'gelap') return t
  } catch {
    /* abaikan jika penyimpanan diblokir */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'
}

export function TemaProvider({ children }) {
  const [tema, setTema] = useState(bacaAwal)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'gelap')
  }, [tema])

  const ganti = () => {
    const baru = tema === 'gelap' ? 'terang' : 'gelap'
    setTema(baru)
    try {
      localStorage.setItem(KUNCI, baru)
    } catch {
      /* abaikan jika penyimpanan diblokir */
    }
  }

  return <Ctx.Provider value={{ tema, gelap: tema === 'gelap', ganti }}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTema = () => useContext(Ctx)