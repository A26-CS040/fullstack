import { useState, useRef } from 'react'
import Field, { inputClass } from './Field'
import { useTransaksi } from '../context/TransaksiContext'
import { pengaturan as pilihan } from '../data/pengaturan'
import FotoPerhiasan, { PilihFoto } from './FotoPerhiasan'
import KonfirmasiSimpan from './KonfirmasiSimpan'
import { galatForm } from '../utils/galat'

const awal = { nama: '', berat: '', kadar: '17K' }
const KOLOM = ['nama', 'berat']

export default function FormTambahStok({ item, selesai }) {
  const { tambahStok, editStok } = useTransaksi()
  const [f, setF] = useState(item ? { nama: item.nama, berat: item.berat, kadar: item.kadar } : awal)
  const [error, setError] = useState({})
  const [sukses, setSukses] = useState('')
  const [proses, setProses] = useState(false)
  const konfirmasiRef = useRef(null)
  const [foto, setFoto] = useState(null)

  const ubah = (e) => setF({ ...f, [e.target.name]: e.target.value })

  const simpan = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!f.nama.trim()) e.nama = 'Nama perhiasan wajib diisi.'
    if (!(Number(f.berat) > 0)) e.berat = 'Berat harus lebih dari 0 gram.'
    setError(e)
    setSukses('')
    if (Object.keys(e).length > 0) return

    setProses(true)
    try {
      const body = { nama: f.nama.trim(), berat: Number(f.berat), kadar: f.kadar }
      const hasil = item ? await editStok(item.id, body, foto) : await tambahStok(body, foto)
      if (item) selesai()
      else {
        setSukses(`"${hasil.nama}" (${hasil.kode}) masuk stok barang baru.`)
        setF(awal)
        setFoto(null)
        ev.target.reset()
      }
    } catch (err) {
      setError(galatForm(err, KOLOM))
    } finally {
      setProses(false)
    }
  }

  return (
    <form ref={konfirmasiRef} onSubmit={simpan} className="space-y-5" noValidate>
      {sukses && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{sukses}</div>
      )}
      {error.umum && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error.umum}</div>
      )}

      <Field label="Nama perhiasan" wajib error={error.nama}>
        <input
          name="nama" value={f.nama} onChange={ubah}
          placeholder="Contoh: Kalung rantai"
          className={inputClass(error.nama)}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Berat (gram)" error={error.berat}>
          <input
            name="berat" type="number" step="0.01" min="0"
            value={f.berat} onChange={ubah}
            className={inputClass(error.berat)}
          />
        </Field>
        <Field label="Kadar">
          <select name="kadar" value={f.kadar} onChange={ubah} className={inputClass()}>
            {pilihan.kadar.map((k) => <option key={k}>{k}</option>)}
          </select>
        </Field>
      </div>

      {item && !foto && <div><p className="mb-2 text-sm text-ink-500">Foto saat ini</p><FotoPerhiasan item={item} className="aspect-[4/3] max-w-xs" /></div>}
      <PilihFoto foto={foto} setFoto={setFoto} error={error.foto} />
      {item && <p className="text-xs text-ink-500">Kosongkan untuk mempertahankan foto saat ini.</p>}
      <button
        type="submit"
        disabled={proses}
        className="w-full rounded-xl bg-ink-900 py-3 text-sm font-semibold text-gold-300 transition hover:bg-ink-700 disabled:opacity-60"
      >
        {proses ? 'Menyimpan...' : item ? 'Simpan perubahan' : 'Tambah ke stok'}
      </button>
      {item && <button type="button" disabled={proses} onClick={selesai} className="w-full rounded-xl border border-ink-200 py-3 text-sm font-medium text-ink-700">Batal edit</button>}
      <KonfirmasiSimpan formRef={konfirmasiRef} />
    </form>
  )
}
