import { Moon, Sun } from 'lucide-react'
import { useTema } from '../context/TemaContext'

// className dipakai untuk menyesuaikan warna sesuai tempat tombol dipasang
export default function TombolTema({ className = '' }) {
  const { gelap, ganti } = useTema()
  const label = gelap ? 'Ganti ke mode terang' : 'Ganti ke mode malam'

  return (
    <button
      type="button"
      onClick={ganti}
      title={label}
      aria-label={label}
      className={`grid size-10 shrink-0 place-items-center rounded-full border transition ${className}`}
    >
      {gelap ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}