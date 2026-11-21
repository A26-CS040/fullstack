import { useState } from 'react'
import Field, { inputClass } from './Field'
import { useTransaksi } from '../context/TransaksiContext'
import { pengaturan as pilihan } from '../data/pengaturan'
import { galatForm } from '../utils/galat'

const awal = { nama: '', berat: '', kadar: '17K' }
const KOLOM = ['nama', 'berat']

export default function FormTambahStok() {
  const { tambahStok } = useTransaksi()
  const [f, setF] = useState(awal)
  const [error, setError] = useState({})
  const [sukses, setSukses] = useState('')
  const [proses, setProses] = useState(false)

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
      const hasil = await tambahStok({ nama: f.nama.trim(), berat: Number(f.berat), kadar: f.kadar })
      setSukses(`"${hasil.nama}" (${hasil.kode}) masuk stok barang baru.`)
      setF(awal)
    } catch (err) {
      setError(galatForm(err, KOLOM))
    } finally {
      setProses(false)
    }
  }

  return (
    <form onSubmit={simpan} className="space-y-5" noValidate>
      {sukses && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{sukses}</div>
      )}
      {error.umum && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error.umum}</div>
      )}

      <Field label="Nama perhiasan" error={error.nama}>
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

      <button
        type="submit"
        disabled={proses}
        className="w-full rounded-xl bg-ink-900 py-3 text-sm font-semibold text-gold-300 transition hover:bg-ink-700 disabled:opacity-60"
      >
        {proses ? 'Menyimpan...' : 'Tambah ke stok'}
      </button>
    </form>
  )
}