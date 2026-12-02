// Grafik garis mini tanpa sumbu, warna mengikuti teks sekitarnya (currentColor)
export default function Sparkline({ data, className = '', label = 'Grafik tren' }) {
  if (!data || data.length < 2) return null

  const min = Math.min(...data)
  const max = Math.max(...data)
  const rentang = max - min
  const W = 100
  const H = 30
  const pad = 3

  const titik = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * W
      // Semua nilai sama -> garis lurus di tengah
      const y = rentang === 0 ? H / 2 : pad + (1 - (v - min) / rentang) * (H - 2 * pad)
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className={className}
    >
      <polyline
        points={titik}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}