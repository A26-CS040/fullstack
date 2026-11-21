import { useState } from 'react'
import { Save, RotateCcw, Info } from 'lucide-react'
import Field, { inputClass } from '../components/Field'
import { useAuth } from '../context/AuthContext'
import { useTransaksi } from '../context/TransaksiContext'
import { usePengaturan } from '../context/PengaturanContext'
import { labelPeran } from '../data/akun'
import { pengaturan as bawaan } from '../data/pengaturan'
import { galatForm } from '../utils/galat'
import { rupiah } from '../utils/format'

const KOLOM = ['hargaBaru', 'hargaLama', 'potongan', 'ongkos', 'saldoAwal']

const keForm = (p) => ({
  hargaBaru: String(p.hargaPerGram.baru),
  hargaLama: String(p.hargaPerGram.lama),
  potongan: String(p.potonganBuybackPerGram),
  ongkos: String(p.ongkosBikinPerGram),
  saldoAwal: String(p.saldoAwal),
})

// Kolom kosong dianggap belum diisi (bukan 0)
const angka = (v) => (v.trim() === '' ? NaN : Number(v))
const aman = (v) => (Number.isFinite(v) ? v : 0)

export default function Pengaturan() {
  const { user } = useAuth()
  const { daftar, muatUlang } = useTransaksi()
  const { pengaturan, simpanPengaturan } = usePengaturan()

  const [f, setF] = useState(() => keForm(pengaturan))
  const [error, setError] = useState({})
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)

  const ubah = (e) => {
    setF({ ...f, [e.target.name]: e.target.value })
    setPesan('')
  }

  const n = {
    hargaBaru: angka(f.hargaBaru),
    hargaLama: angka(f.hargaLama),
    potongan: angka(f.potongan),
    ongkos: angka(f.ongkos),
    saldoAwal: angka(f.saldoAwal),
  }

  const validasi = () => {
    const e = {}
    if (!(n.hargaBaru > 0)) e.hargaBaru = 'Harga harus lebih dari 0.'
    if (!(n.hargaLama > 0)) e.hargaLama = 'Harga harus lebih dari 0.'
    if (!(n.potongan >= 0)) e.potongan = 'Isi dengan angka 0 atau lebih.'
    else if (n.hargaLama > 0 && n.potongan >= n.hargaLama) {
      e.potongan = 'Potongan harus lebih kecil dari harga barang lama.'
    }
    if (!(n.ongkos >= 0)) e.ongkos = 'Isi dengan angka 0 atau lebih.'
    if (!(n.saldoAwal >= 0)) e.saldoAwal = 'Isi dengan angka 0 atau lebih.'
    return e
  }

  const simpan = async (ev) => {
    ev.preventDefault()
    const e = validasi()
    setError(e)
    setPesan('')
    if (Object.keys(e).length > 0) return

    const baru = {
      saldoAwal: Math.round(n.saldoAwal),
      potonganBuybackPerGram: Math.round(n.potongan),
      ongkosBikinPerGram: Math.round(n.ongkos),
      hargaPerGram: { baru: Math.round(n.hargaBaru), lama: Math.round(n.hargaLama) },
    }

    const berubah =
      baru.saldoAwal !== pengaturan.saldoAwal ||
      baru.potonganBuybackPerGram !== pengaturan.potonganBuybackPerGram ||
      baru.ongkosBikinPerGram !== pengaturan.ongkosBikinPerGram ||
      baru.hargaPerGram.baru !== pengaturan.hargaPerGram.baru ||
      baru.hargaPerGram.lama !== pengaturan.hargaPerGram.lama

    if (!berubah) {
      setPesan('Tidak ada yang berubah.')
      return
    }

    if (
      baru.saldoAwal !== pengaturan.saldoAwal &&
      daftar.length > 0 &&
      !window.confirm(
        'Mengubah saldo awal akan mengubah saldo kas di SEMUA tanggal pada laporan. Lanjutkan?',
      )
    ) {
      return
    }

    setProses(true)
    try {
      const tersimpan = await simpanPengaturan(baru)
      await muatUlang() // memuat ulang log dan semua rekap
      setF(keForm(tersimpan))
      setPesan('Pengaturan berhasil disimpan.')
    } catch (err) {
      setError(galatForm(err, KOLOM))
    } finally {
      setProses(false)
    }
  }

  const isiNilaiAwal = () => {
    setF(keForm(bawaan))
    setError({})
    setPesan('Nilai awal sudah diisi di form. Klik "Simpan pengaturan" untuk menerapkannya.')
  }

  // Contoh hitungan langsung (mengikuti isi form)
  const contohBuyback = aman(n.hargaLama) - aman(n.potongan)
  const contohJual = aman(n.hargaBaru) + aman(n.ongkos)

  return (
    <div className="grid gap-6 xl:grid-cols-5">
      <form
        onSubmit={simpan}
        noValidate
        className="space-y-6 rounded-2xl border border-ink-100 bg-white p-6 xl:col-span-3"
      >
        <div>
          <h2 className="text-base font-semibold">Harga dan potongan</h2>
          <p className="mt-1 text-sm text-ink-500">
            Ubah sesuai harga pasar hari ini. Berlaku untuk transaksi berikutnya.
          </p>
        </div>

        {pesan && (
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{pesan}</div>
        )}
        {error.umum && (
          <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error.umum}</div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Harga barang baru per gram (Rp)" error={error.hargaBaru}>
            <input
              name="hargaBaru" type="number" min="0"
              value={f.hargaBaru} onChange={ubah}
              className={inputClass(error.hargaBaru)}
            />
          </Field>

          <Field label="Harga barang lama per gram (Rp)" error={error.hargaLama}>
            <input
              name="hargaLama" type="number" min="0"
              value={f.hargaLama} onChange={ubah}
              className={inputClass(error.hargaLama)}
            />
          </Field>

          <Field
            label="Potongan buyback per gram (Rp)"
            error={error.potongan}
            hint="Standar saat ini. Potongan tambahan diisi per transaksi."
          >
            <input
              name="potongan" type="number" min="0"
              value={f.potongan} onChange={ubah}
              className={inputClass(error.potongan)}
            />
          </Field>

          <Field label="Ongkos bikin per gram (Rp)" error={error.ongkos} hint="Hanya untuk barang baru.">
            <input
              name="ongkos" type="number" min="0"
              value={f.ongkos} onChange={ubah}
              className={inputClass(error.ongkos)}
            />
          </Field>
        </div>

        <div className="border-t border-ink-100 pt-6">
          <h2 className="text-base font-semibold">Kas</h2>
          <div className="mt-4 max-w-sm">
            <Field
              label="Saldo awal kas (Rp)"
              error={error.saldoAwal}
              hint="Saldo sebelum transaksi pertama yang tercatat di aplikasi."
            >
              <input
                name="saldoAwal" type="number" min="0"
                value={f.saldoAwal} onChange={ubah}
                className={inputClass(error.saldoAwal)}
              />
            </Field>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={proses}
            className="flex items-center gap-2 rounded-xl bg-gold-500 px-6 py-3 text-sm font-semibold text-ink-900 transition hover:bg-gold-600 hover:text-white disabled:opacity-60"
          >
            <Save size={16} /> {proses ? 'Menyimpan...' : 'Simpan pengaturan'}
          </button>
          <button
            type="button"
            onClick={isiNilaiAwal}
            className="flex items-center gap-2 rounded-xl border border-ink-200 px-5 py-3 text-sm font-medium text-ink-700 transition hover:border-gold-500"
          >
            <RotateCcw size={16} /> Isi dengan nilai awal
          </button>
        </div>
      </form>

      <div className="space-y-6 xl:col-span-2">
        <div className="rounded-2xl bg-ink-900 p-6 text-white">
          <h3 className="text-base font-semibold">Contoh hitungan per 1 gram</h3>
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="text-ink-400">Buyback barang lama (kondisi baik)</p>
              <p className="mt-1 text-ink-300">
                {rupiah(aman(n.hargaLama))} − {rupiah(aman(n.potongan))}
              </p>
              <p className="text-xl font-semibold text-gold-300">{rupiah(contohBuyback)}</p>
            </div>
            <div className="border-t border-white/10 pt-4">
              <p className="text-ink-400">Penjualan barang baru</p>
              <p className="mt-1 text-ink-300">
                {rupiah(aman(n.hargaBaru))} + ongkos bikin {rupiah(aman(n.ongkos))}
              </p>
              <p className="text-xl font-semibold text-gold-300">{rupiah(contohJual)}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <h3 className="text-base font-semibold">Pengguna aktif</h3>
          <p className="mt-3 text-sm font-medium">{user.nama}</p>
          <p className="text-sm text-ink-500">{labelPeran[user.peran]}</p>
          <p className="mt-4 flex gap-2 rounded-xl bg-gold-50 p-3 text-xs text-gold-700">
            <Info size={14} className="mt-0.5 shrink-0" />
            Pengaturan tersimpan di server dan berlaku untuk semua pengguna. Transaksi lama tetap
            memakai harga saat transaksi itu dicatat.
          </p>
        </div>
      </div>
    </div>
  )
}