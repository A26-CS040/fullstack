import { useState, useRef } from 'react'
import { AlertTriangle } from 'lucide-react'
import Field, { inputClass } from './Field'
import { useTransaksi } from '../context/TransaksiContext'
import { useApiData } from '../hooks/useApiData'
import { pengaturan as pilihan } from '../data/pengaturan'
import { galatForm } from '../utils/galat'
import { rupiah } from '../utils/format'
import InputRupiah from './InputRupiah'
import KonfirmasiSimpan from './KonfirmasiSimpan'

const KOLOM = ['kategoriKas', 'nama', 'total', 'catatan']

export default function FormKas({ jenis }) {
  const masuk = jenis === 'kas_masuk'
  const kategori = masuk ? pilihan.kategoriKasMasuk : pilihan.kategoriKasKeluar
  const awal = { kategoriKas: kategori[0], nama: '', total: '', catatan: '' }

  const { tambahKas } = useTransaksi()
  const { data: rekap } = useApiData('/rekap') // saldo kas hari ini dari server
  const [f, setF] = useState(awal)
  const [error, setError] = useState({})
  const [sukses, setSukses] = useState('')
  const [proses, setProses] = useState(false)
  const konfirmasiRef = useRef(null)

  const ubah = (e) => setF({ ...f, [e.target.name]: e.target.value })

  const total = Math.round(Number(f.total) || 0)
  const saldo = rekap?.saldoAkhir
  const melebihiSaldo = !masuk && saldo !== undefined && total > saldo

  const simpan = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!f.nama.trim()) e.nama = 'Keterangan wajib diisi.'
    if (!(total > 0)) e.total = 'Nominal harus lebih dari 0.'
    setError(e)
    setSukses('')
    if (Object.keys(e).length > 0) return

    setProses(true)
    try {
      const hasil = await tambahKas({
        jenis,
        kategoriKas: f.kategoriKas,
        nama: f.nama.trim(),
        total,
        catatan: f.catatan.trim(),
      })
      setSukses(`${masuk ? 'Kas masuk' : 'Kas keluar'} ${rupiah(hasil.total)} berhasil disimpan.`)
      setF(awal)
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

      <div className="rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-500">
        Saldo kas saat ini:{' '}
        <span className="font-semibold text-ink-900">{saldo === undefined ? '...' : rupiah(saldo)}</span>
      </div>

      <Field label="Kategori" error={error.kategoriKas}>
        <select name="kategoriKas" value={f.kategoriKas} onChange={ubah} className={inputClass()}>
          {kategori.map((k) => <option key={k}>{k}</option>)}
        </select>
      </Field>

      <Field label="Keterangan" error={error.nama}>
        <input
          name="nama" value={f.nama} onChange={ubah}
          placeholder={masuk ? 'Contoh: Tambahan modal dari pemilik' : 'Contoh: Belanja emas di pabrik Garut'}
          className={inputClass(error.nama)}
        />
      </Field>

      <Field label="Nominal (Rp)" error={error.total}>
        <InputRupiah name="total" value={f.total} onChange={ubah} error={error.total} />
      </Field>

      <Field label="Catatan (opsional)" error={error.catatan}>
        <input name="catatan" value={f.catatan} onChange={ubah} className={inputClass(error.catatan)} />
      </Field>

      {melebihiSaldo && (
        <p className="flex gap-2 rounded-xl bg-gold-50 p-4 text-sm text-gold-700">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          Pengeluaran ini melebihi saldo kas saat ini. Pastikan nominalnya sudah benar.
        </p>
      )}

      <button
        type="submit"
        disabled={proses}
        className="w-full rounded-xl bg-gold-500 py-3 text-sm font-semibold text-ink-900 transition hover:bg-gold-600 hover:text-white disabled:opacity-60"
      >
        {proses ? 'Menyimpan...' : masuk ? 'Simpan kas masuk' : 'Simpan kas keluar'}
      </button>
      <KonfirmasiSimpan formRef={konfirmasiRef} />
    </form>
  )
}
