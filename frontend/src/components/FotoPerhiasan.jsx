import { useEffect, useState, useMemo } from 'react'
import { Gem } from 'lucide-react'
import { api } from '../api'
import { inputClass } from './Field'

export default function FotoPerhiasan({ item, className = 'aspect-[4/3]' }) {
  const [gagal, setGagal] = useState(false)
  const [url, setUrl] = useState('')
  const foto = item.foto
  useEffect(() => {
    if (!foto) return
    let batal = false
    let sementara
    api.foto(foto).then((u) => {
      if (batal) URL.revokeObjectURL(u)
      else { sementara = u; setUrl(u); setGagal(false) }
    }).catch(() => { if (!batal) setGagal(true) })
    return () => { batal = true; if (sementara) URL.revokeObjectURL(sementara) }
  }, [foto])
  return (
    <div className={`grid w-full place-items-center overflow-hidden rounded-xl bg-ink-50 text-ink-300 ${className}`}>
      {item.foto && url && !gagal ? (
        <img src={url} alt={`Foto ${item.nama}`} className="size-full object-cover" onError={() => setGagal(true)} />
      ) : (
        <Gem size={24} aria-label="Foto belum tersedia" />
      )}
    </div>
  )
}

export function PilihFoto({ foto, setFoto, error }) {
  const pratinjau = useMemo(() => foto ? URL.createObjectURL(foto) : '', [foto])
  useEffect(() => () => { if (pratinjau) URL.revokeObjectURL(pratinjau) }, [pratinjau])
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink-700">Foto perhiasan (opsional)</span>
      {pratinjau && <img src={pratinjau} alt="Pratinjau foto perhiasan" className="mb-3 aspect-[4/3] w-full max-w-xs rounded-xl object-cover" />}
      <input
        name="foto" type="file" accept="image/jpeg,image/png,image/webp"
        onChange={(e) => setFoto(e.target.files[0] ?? null)} className={inputClass(error)}
      />
      <span className="mt-1 block text-xs text-ink-400">JPG, PNG, atau WebP. Maksimal 2 MB.</span>
      {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  )
}
