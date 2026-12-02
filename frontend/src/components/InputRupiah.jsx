import { useLayoutEffect, useRef } from 'react'
import { inputClass } from './Field'
import { olahKetikan, tampil } from '../utils/rupiahInput'

// Kolom isian rupiah: awalan "Rp", titik ribuan otomatis, hanya angka.
// `value` berupa teks angka murni. `onChange` dipanggil dengan bentuk { target: { name, value } },
// sehingga handler yang sudah ada (e.target.name dan e.target.value) tetap bisa dipakai.
export default function InputRupiah({ name, value, onChange, error, ...sisa }) {
  const ref = useRef(null)
  const kursor = useRef(null) // jumlah angka di kiri kursor setelah mengetik

  const ubah = (e) => {
    const el = e.target
    const { digit, kiri } = olahKetikan(el.value, el.selectionStart ?? el.value.length, value)
    kursor.current = kiri
    onChange({ target: { name, value: digit } })
  }

  // Setelah angka diformat ulang (titik ribuan), kembalikan kursor ke tempat semula
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || kursor.current === null || document.activeElement !== el) return
    let sisaAngka = kursor.current
    let pos = 0
    while (pos < el.value.length && sisaAngka > 0) {
      if (/\d/.test(el.value[pos])) sisaAngka -= 1
      pos += 1
    }
    el.setSelectionRange(pos, pos)
    kursor.current = null
  }, [value])

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-400"
      >
        Rp
      </span>
      <input
        {...sisa}
        ref={ref}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={tampil(value)}
        onChange={ubah}
        className={`${inputClass(error)} pl-10`}
      />
    </div>
  )
}