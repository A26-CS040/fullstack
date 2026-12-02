import { useCallback, useEffect, useState } from 'react'

export const LEBAR_MIN = 208
export const LEBAR_MAX = 360
export const LEBAR_BAWAAN = 256
export const LEBAR_CIUT = 72
const AMBANG_CIUT = 140 // ditarik lebih sempit dari ini -> mengecil jadi ikon
const KUNCI = 'cahaya-alam-sidebar'

const batas = (n) => Math.min(LEBAR_MAX, Math.max(LEBAR_MIN, Math.round(n)))

function baca() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI))
    return {
      lebar: Number.isFinite(d?.lebar) ? batas(d.lebar) : LEBAR_BAWAAN,
      ciut: d?.ciut === true,
    }
  } catch {
    return { lebar: LEBAR_BAWAAN, ciut: false }
  }
}

// Lebar dan keadaan ciut sidebar. Ini hanya preferensi tampilan, disimpan di browser ini.
export function useSidebar() {
  const [s, setS] = useState(baca)

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(s))
    } catch {
      /* abaikan jika penyimpanan diblokir */
    }
  }, [s])

  // Dipanggil saat menarik pegangan: x = posisi kursor dari tepi kiri layar
  const seret = useCallback(
    (x) =>
      setS((p) => {
        if (x < AMBANG_CIUT) return p.ciut ? p : { ...p, ciut: true }
        return { lebar: batas(x), ciut: false }
      }),
    [],
  )
  const gantiCiut = useCallback(() => setS((p) => ({ ...p, ciut: !p.ciut })), [])
  const atur = useCallback((lebar) => setS({ lebar: batas(lebar), ciut: false }), [])
  const reset = useCallback(() => setS({ lebar: LEBAR_BAWAAN, ciut: false }), [])

  return { lebar: s.lebar, ciut: s.ciut, seret, gantiCiut, atur, reset }
}