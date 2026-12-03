import { useState, useRef } from 'react'
import { AlertTriangle } from 'lucide-react'
import Field, { inputClass } from './Field'
import { useTransaksi } from '../context/TransaksiContext'
import { usePengaturan } from '../context/PengaturanContext'
import { hitungBuyback } from '../utils/hitung'
import { galatForm } from '../utils/galat'
import { rupiah } from '../utils/format'
import InputRupiah from './InputRupiah'
import { PilihFoto } from './FotoPerhiasan'
import Pembayaran from './Pembayaran'
import KonfirmasiSimpan from './KonfirmasiSimpan'

const KOLOM = [
  'nama', 'beratSurat', 'beratTimbang', 'hargaLama',
  'potonganPerGram', 'potonganTambahan', 'noSurat', 'catatan', 'totalAkhir', 'foto',
]

const buatAwal = (p) => ({
  nama: '',
  beratSurat: '',
  beratTimbang: '',
  kadar: '17K',
  hargaLama: String(p.hargaPerGram.lama),
  potonganPerGram: String(p.potonganBuybackPerGram),
  kondisi: 'baik',
  potonganTambahan: '',
  noSurat: '',
  catatan: '',
})

export default function FormBuyback() {
  const { tambahBuyback } = useTransaksi()
  const { pengaturan } = usePengaturan()
  const awal = buatAwal(pengaturan)
  const daftarKadar = pengaturan.kadar ?? ['17K']

  const [f, setF] = useState(awal)
  const [error, setError] = useState({})
  const [sukses, setSukses] = useState('')
  const [proses, setProses] = useState(false)
  const konfirmasiRef = useRef(null)
  const [foto, setFoto] = useState(null)
  const [totalAkhir, setTotalAkhir] = useState('')

  const ubah = (e) => setF({ ...f, [e.target.name]: e.target.value })

  // Pratinjau hitungan (hasil resmi tetap dihitung server)
  const beratSurat = Number(f.beratSurat) || 0
  const beratTimbang = Number(f.beratTimbang) || 0
  const hargaLama = Number(f.hargaLama) || 0
  const potonganPerGram = Number(f.potonganPerGram) || 0
  const potonganTambahan = Number(f.potonganTambahan) || 0

  const h = hitungBuyback({ beratTimbang, hargaLama, potonganPerGram, potonganTambahan })
  const selisihBerat = beratSurat - beratTimbang

  // Peringatan (tidak menghalangi penyimpanan)
  const peringatan = []
  if (beratSurat > 0 && beratTimbang > 0 && selisihBerat > 0.005) {
    peringatan.push(
      `Berat kurang ${selisihBerat.toFixed(2)} g dari surat emas. Periksa apakah ada bagian yang hilang dan perlu potongan tambahan.`,
    )
  }
  if (beratSurat > 0 && beratTimbang > beratSurat) {
    peringatan.push('Berat timbang lebih besar dari surat emas. Periksa kembali timbangan atau surat.')
  }
  if (f.kondisi !== 'baik' && potonganTambahan === 0) {
    peringatan.push('Kondisi emas tidak baik, tetapi potongan tambahan masih 0.')
  }

  const validasi = () => {
    const e = {}
    if (!f.nama.trim()) e.nama = 'Nama perhiasan wajib diisi.'
    if (!(beratTimbang > 0)) e.beratTimbang = 'Berat timbang harus lebih dari 0 gram.'
    if (!(hargaLama > 0)) e.hargaLama = 'Harga per gram harus lebih dari 0.'
    if (potonganPerGram < 0) e.potonganPerGram = 'Potongan tidak boleh minus.'
    if (potonganTambahan < 0) e.potonganTambahan = 'Potongan tidak boleh minus.'
    if (!e.beratTimbang && !e.hargaLama && !(h.total > 0)) {
      e.potonganTambahan = 'Total buyback jadi nol atau minus. Periksa potongannya.'
    }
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
      const hasil = await tambahBuyback({
        nama: f.nama.trim(),
        beratTimbang,
        beratSurat,
        kadar: f.kadar,
        kondisi: f.kondisi,
        hargaLama,
        potonganPerGram,
        potonganTambahan,
        noSurat: f.noSurat.trim(),
        catatan: f.catatan.trim(),
        ...(totalAkhir ? { totalAkhir: Number(totalAkhir) } : {}),
      }, foto)
      setSukses(`Buyback "${hasil.nama}" ${rupiah(hasil.total)} berhasil disimpan.`)
      setF(awal); setFoto(null); setTotalAkhir('')
    } catch (err) {
      setError(galatForm(err, KOLOM))
    } finally {
      setProses(false)
    }
  }

  return (
    <form ref={konfirmasiRef} onSubmit={simpan} className="space-y-5" noValidate>
      <p className="rounded-xl bg-gold-50 px-4 py-3 text-sm text-gold-700">Beli kembali emas dari pelanggan. Setelah disimpan, perhiasan dan fotonya masuk ke stok barang lama.</p>
      {sukses && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{sukses}</div>
      )}
      {error.umum && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error.umum}</div>
      )}

      <Field label="Nama perhiasan" wajib error={error.nama}>
        <input
          name="nama" value={f.nama} onChange={ubah}
          placeholder="Contoh: Gelang rantai + gantelan"
          className={inputClass(error.nama)}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Berat di surat emas (gram)" error={error.beratSurat} hint="Opsional, untuk pembanding.">
          <input
            name="beratSurat" type="number" step="0.01" min="0"
            value={f.beratSurat} onChange={ubah}
            className={inputClass(error.beratSurat)}
          />
        </Field>

        <Field label="Berat timbang sekarang (gram)" wajib error={error.beratTimbang} hint="Berat hasil menimbang emas yang diterima hari ini.">
          <input
            name="beratTimbang" type="number" step="0.01" min="0"
            value={f.beratTimbang} onChange={ubah}
            className={inputClass(error.beratTimbang)}
          />
        </Field>

        <Field label="Kadar">
          <select name="kadar" value={f.kadar} onChange={ubah} className={inputClass()}>
            {daftarKadar.map((k) => <option key={k}>{k}</option>)}
          </select>
        </Field>

        <Field label="Kondisi emas">
          <select name="kondisi" value={f.kondisi} onChange={ubah} className={inputClass()}>
            <option value="baik">Baik</option>
            <option value="rusak">Rusak</option>
            <option value="hilang">Ada bagian hilang</option>
          </select>
        </Field>

        <Field label="Harga barang lama per gram (Rp)" error={error.hargaLama}>
          <InputRupiah name="hargaLama" value={f.hargaLama} onChange={ubah} error={error.hargaLama} />
        </Field>

        <Field
          label="Potongan standar per gram (Rp)"
          error={error.potonganPerGram}
          hint="Mengikuti standar pasar, bisa berubah."
        >
          <InputRupiah name="potonganPerGram" value={f.potonganPerGram} onChange={ubah} error={error.potonganPerGram} />
        </Field>
      </div>

      <Field
        label="Potongan tambahan (Rp)"
        error={error.potonganTambahan}
        hint="Jumlah rupiah keseluruhan. Isi jika emas rusak atau ada bagian yang hilang."
      >
        <InputRupiah name="potonganTambahan" value={f.potonganTambahan} onChange={ubah} error={error.potonganTambahan} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="No. surat emas (opsional)" error={error.noSurat}>
          <input name="noSurat" value={f.noSurat} onChange={ubah} className={inputClass(error.noSurat)} />
        </Field>
        <Field label="Catatan (opsional)" error={error.catatan}>
          <input
            name="catatan" value={f.catatan} onChange={ubah}
            placeholder="Contoh: gantelan hilang"
            className={inputClass(error.catatan)}
          />
        </Field>
      </div>

      <PilihFoto foto={foto} setFoto={setFoto} error={error.foto} />

      {peringatan.length > 0 && (
        <div className="space-y-2 rounded-xl bg-gold-50 p-4">
          {peringatan.map((p) => (
            <p key={p} className="flex gap-2 text-sm text-gold-700">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              {p}
            </p>
          ))}
        </div>
      )}

      {/* Rincian hitungan */}
      <div className="rounded-xl bg-ink-900 p-5 text-white">
        <div className="flex justify-between text-sm text-ink-300">
          <span>Nilai emas ({beratTimbang} g × {rupiah(hargaLama)})</span>
          <span>{rupiah(h.nilaiEmas)}</span>
        </div>
        <div className="mt-1.5 flex justify-between text-sm text-ink-300">
          <span>Potongan standar ({beratTimbang} g × {rupiah(potonganPerGram)})</span>
          <span>− {rupiah(h.potonganStandar)}</span>
        </div>
        <div className="mt-1.5 flex justify-between text-sm text-ink-300">
          <span>Potongan tambahan</span>
          <span>− {rupiah(potonganTambahan)}</span>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
          <span className="font-medium">Nilai hasil hitung</span>
          <span className="text-xl font-semibold text-gold-300">{rupiah(h.total)}</span>
        </div>
      </div>

      <Field label="Nilai akhir yang dibayar (opsional)" error={error.totalAkhir} hint="Kosongkan untuk memakai nilai hasil hitung. Hanya berlaku pada transaksi ini.">
        <InputRupiah name="totalAkhir" value={totalAkhir} onChange={(e) => setTotalAkhir(e.target.value)} error={error.totalAkhir} />
      </Field>
      <Pembayaran total={Number(totalAkhir || h.total)} arah="keluar" />

      <button
        type="submit"
        disabled={proses}
        className="w-full rounded-xl bg-gold-500 py-3 text-sm font-semibold text-ink-900 transition hover:bg-gold-600 hover:text-white disabled:opacity-60"
      >
        {proses ? 'Menyimpan...' : 'Simpan buyback'}
      </button>
      <KonfirmasiSimpan formRef={konfirmasiRef} />
    </form>
  )
}
