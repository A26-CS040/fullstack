import { useState } from 'react'
import Field, { inputClass } from './Field'
import { useTransaksi } from '../context/TransaksiContext'
import { usePengaturan } from '../context/PengaturanContext'
import { hitungPenjualan } from '../utils/hitung'
import { galatForm } from '../utils/galat'
import { rupiah, gram } from '../utils/format'

const awal = { stokId: '', harga: '', ongkos: '', noSurat: '' }
const KOLOM = ['stokId', 'harga', 'ongkos', 'noSurat']

export default function FormPenjualan() {
  const { tambahPenjualan, stok } = useTransaksi()
  const { pengaturan } = usePengaturan()
  const [f, setF] = useState(awal)
  const [error, setError] = useState({})
  const [sukses, setSukses] = useState('')
  const [proses, setProses] = useState(false)

  const tersedia = stok.filter((s) => s.status === 'tersedia')
  const item = tersedia.find((s) => s.id === f.stokId)

  const ubah = (e) => setF({ ...f, [e.target.name]: e.target.value })

  // Pilih item -> harga dan ongkos terisi sesuai kategorinya
  const pilihItem = (e) => {
    const dipilih = tersedia.find((s) => s.id === e.target.value)
    setF({
      ...f,
      stokId: e.target.value,
      harga: dipilih ? String(pengaturan.hargaPerGram[dipilih.kategori]) : '',
      ongkos: dipilih?.kategori === 'baru' ? String(pengaturan.ongkosBikinPerGram) : '0',
    })
  }

  // Pratinjau hitungan (hasil resmi tetap dihitung server)
  const berat = item?.berat ?? 0
  const harga = Number(f.harga) || 0
  const baru = item?.kategori === 'baru'
  const ongkos = baru ? Number(f.ongkos) || 0 : 0
  const h = hitungPenjualan({ berat, harga, ongkos, barangBaru: baru })

  const validasi = () => {
    const e = {}
    if (!item) e.stokId = 'Pilih perhiasan dari stok.'
    if (!(harga > 0)) e.harga = 'Harga per gram harus lebih dari 0.'
    if (baru && Number(f.ongkos) < 0) e.ongkos = 'Ongkos tidak boleh minus.'
    return e
  }

  const simpan = async (ev) => {
    ev.preventDefault()
    const e = validasi()
    setError(e)
    setSukses('')
    if (Object.keys(e).length > 0) return

    setProses(true)
    try {
      const hasil = await tambahPenjualan({
        stokId: item.id,
        harga,
        ongkos: baru && f.ongkos !== '' ? Number(f.ongkos) : undefined,
        noSurat: f.noSurat.trim(),
      })
      setSukses(`Penjualan "${hasil.nama}" ${rupiah(hasil.total)} berhasil disimpan.`)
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

      <Field
        label="Perhiasan yang dijual"
        error={error.stokId}
        hint={tersedia.length === 0 ? 'Stok kosong. Tambah stok di menu Stok Perhiasan.' : undefined}
      >
        <select name="stokId" value={f.stokId} onChange={pilihItem} className={inputClass(error.stokId)}>
          <option value="">— Pilih dari stok ({tersedia.length} tersedia) —</option>
          {tersedia.map((s) => (
            <option key={s.id} value={s.id}>
              {s.kode} · {s.nama} · {gram(s.berat)} · {s.kadar} · {s.kategori === 'baru' ? 'Baru' : 'Lama'}
            </option>
          ))}
        </select>
      </Field>

      {item && (
        <div className="grid gap-3 rounded-xl bg-ink-50 p-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-ink-400">Kategori</p>
            <p className="font-medium">{baru ? 'Barang baru' : 'Barang lama'}</p>
          </div>
          <div>
            <p className="text-xs text-ink-400">Berat</p>
            <p className="font-medium">{gram(item.berat)}</p>
          </div>
          <div>
            <p className="text-xs text-ink-400">Kadar</p>
            <p className="font-medium">{item.kadar}</p>
          </div>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Harga per gram (Rp)" error={error.harga} hint="Bisa diubah mengikuti harga hari ini.">
          <input
            name="harga" type="number" min="0"
            value={f.harga} onChange={ubah}
            className={inputClass(error.harga)}
          />
        </Field>

        {baru && (
          <Field label="Ongkos bikin per gram (Rp)" error={error.ongkos} hint="Hanya untuk barang baru.">
            <input
              name="ongkos" type="number" min="0"
              value={f.ongkos} onChange={ubah}
              className={inputClass(error.ongkos)}
            />
          </Field>
        )}
      </div>

      <Field label="No. surat emas (opsional)" error={error.noSurat}>
        <input name="noSurat" value={f.noSurat} onChange={ubah} className={inputClass(error.noSurat)} />
      </Field>

      {/* Rincian hitungan */}
      <div className="rounded-xl bg-ink-900 p-5 text-white">
        <div className="flex justify-between text-sm text-ink-300">
          <span>Nilai emas ({berat} g × {rupiah(harga)})</span>
          <span>{rupiah(h.nilaiEmas)}</span>
        </div>
        {baru && (
          <div className="mt-1.5 flex justify-between text-sm text-ink-300">
            <span>Ongkos bikin</span>
            <span>{rupiah(h.totalOngkos)}</span>
          </div>
        )}
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
          <span className="font-medium">Total yang dibayar pelanggan</span>
          <span className="text-xl font-semibold text-gold-300">{rupiah(h.total)}</span>
        </div>
      </div>

      <button
        type="submit"
        disabled={proses}
        className="w-full rounded-xl bg-gold-500 py-3 text-sm font-semibold text-ink-900 transition hover:bg-gold-600 hover:text-white disabled:opacity-60"
      >
        {proses ? 'Menyimpan...' : 'Simpan penjualan'}
      </button>
    </form>
  )
}