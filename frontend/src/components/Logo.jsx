import tanda from '../assets/logo-mark.webp'
import penuh from '../assets/logo-cahaya-alam.webp'

// Lambang kecil (dua segitiga dan sinar). Dekoratif, karena selalu berdampingan dengan tulisan "Cahaya Alam".
export function LogoMark({ className = '' }) {
  return <img src={tanda} alt="" width="254" height="160" draggable="false" className={className} />
}

// Lambang di dalam kotak gelap, supaya tetap terbaca di latar terang (navbar putih dan bar atas)
export function KotakMark({ className = '' }) {
  return (
    <span className={`grid h-9 w-11 shrink-0 place-items-center rounded-lg bg-ink-900 ${className}`}>
      <LogoMark className="h-6 w-auto" />
    </span>
  )
}

// Logo lengkap (TOKO EMAS, lambang, CAHAYA ALAM). Dipakai di atas latar gelap.
export function LogoPenuh({ className = '' }) {
  return (
    <img
      src={penuh}
      alt="Logo Toko Emas Cahaya Alam"
      width="640"
      height="603"
      draggable="false"
      className={className}
    />
  )
}