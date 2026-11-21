import { useState } from 'react'
import { ShoppingBag, Repeat, Gem, TrendingUp, Sparkles } from 'lucide-react'
import KartuRingkasan from '../components/KartuRingkasan'
import GrafikArusKas from '../components/GrafikArusKas'
import { useAuth } from '../context/AuthContext'
import { useTransaksi } from '../context/TransaksiContext'
import { useApiData } from '../hooks/useApiData'
import { hariIniWIB, geserTeks } from '../utils/rekap'
import { rupiah, gram, persenPerubahan } from '../utils/format'
import KartuCekFisik from '../components/KartuCekFisik'

export default function Dashboard() {
  const { daftar, isiDataContoh, resetData } = useTransaksi()
  const { user } = useAuth()
  const owner = user?.peran === 'owner'

  const hari = hariIniWIB()
  const { data: r, galat: galatHariIni } = useApiData(`/rekap?tanggal=${hari}`)
  const { data: k, galat: galatKemarin } = useApiData(`/rekap?tanggal=${geserTeks(hari, -1)}`)

  const [info, setInfo] = useState('')

  const jalankan = async (fungsi) => {
    setInfo('')
    try {
      await fungsi()
    } catch (e) {
      setInfo(e.message)
    }
  }

  const reset = () => {
    if (window.confirm('Hapus semua transaksi dan kembalikan stok ke data awal?')) jalankan(resetData)
  }

  if (!r || !k) {
    const galat = galatHariIni || galatKemarin
    return (
      <div
        className={`rounded-2xl border p-8 text-sm ${
          galat ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-ink-100 bg-white text-ink-400'
        }`}
      >
        {galat || 'Memuat ringkasan...'}
      </div>
    )
  }

  const persenSaldo = persenPerubahan(r.saldoAkhir, k.saldoAkhir)
  const stokAkhir = r.stok.akhir
  const porsiBaru = stokAkhir.gram > 0 ? (stokAkhir.baru.gram / stokAkhir.gram) * 100 : 0

  return (
    <div className="space-y-6">
      {info && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{info}</div>}

      {/* Banner saat belum ada transaksi */}
      {daftar.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gold-50 p-5">
          <p className="text-sm text-gold-700">
            Belum ada transaksi. Catat transaksi di menu Transaksi
            {owner ? ', atau isi data contoh 14 hari untuk melihat grafik.' : '.'}
          </p>
          {owner && (
            <button
              onClick={() => jalankan(isiDataContoh)}
              className="flex items-center gap-2 rounded-xl bg-ink-900 px-4 py-2 text-sm font-medium text-gold-300 transition hover:bg-ink-700"
            >
              <Sparkles size={16} /> Isi data contoh
            </button>
          )}
        </div>
      )}

      {/* Baris 1: saldo kas + stok */}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-2xl bg-ink-900 p-7 text-white xl:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-300">Saldo kas hari ini</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-500/15 px-2.5 py-1 text-xs font-medium text-gold-300">
              <TrendingUp size={14} />
              {persenSaldo >= 0 ? '+' : ''}
              {persenSaldo.toFixed(1)}% dari kemarin
            </span>
          </div>

          <p className="mt-3 text-4xl font-semibold tracking-tight text-gold-300">
            {rupiah(r.saldoAkhir)}
          </p>
          <p className="mt-1 text-sm text-ink-400">Saldo kemarin {rupiah(k.saldoAkhir)}</p>

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-xs text-ink-400">Uang masuk hari ini</p>
              <p className="mt-1 text-lg font-semibold">{rupiah(r.masuk)}</p>
            </div>
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-xs text-ink-400">Uang keluar hari ini</p>
              <p className="mt-1 text-lg font-semibold">{rupiah(r.keluar)}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl bg-gold-50 text-gold-600">
              <Gem size={20} />
            </div>
            <div>
              <p className="text-sm text-ink-500">Total stok perhiasan</p>
              <p className="text-2xl font-semibold tracking-tight">{stokAkhir.item} item</p>
            </div>
          </div>

          <p className="mt-4 text-sm text-ink-500">Berat total {gram(stokAkhir.gram)}</p>

          <div className="mt-5 flex h-2.5 overflow-hidden rounded-full bg-ink-100">
            <div className="bg-gold-500" style={{ width: `${porsiBaru}%` }} />
            <div className="bg-ink-800" style={{ width: `${stokAkhir.gram > 0 ? 100 - porsiBaru : 0}%` }} />
          </div>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-ink-700">
                <span className="size-2.5 rounded-full bg-gold-500" /> Barang baru
              </span>
              <span className="font-medium">
                {stokAkhir.baru.item} item · {gram(stokAkhir.baru.gram)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-ink-700">
                <span className="size-2.5 rounded-full bg-ink-800" /> Barang lama
              </span>
              <span className="font-medium">
                {stokAkhir.lama.item} item · {gram(stokAkhir.lama.gram)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Baris 2: penjualan + buyback */}
      <div className="grid gap-6 md:grid-cols-2">
        <KartuRingkasan
          judul="Penjualan hari ini"
          nilai={rupiah(r.penjualan.total)}
          keterangan={`${r.penjualan.jumlah} transaksi`}
          ikon={ShoppingBag}
          sekarang={r.penjualan.total}
          kemarin={k.penjualan.total}
        />
        <KartuRingkasan
          judul="Buyback hari ini"
          nilai={rupiah(r.buyback.total)}
          keterangan={`${r.buyback.jumlah} transaksi`}
          ikon={Repeat}
          sekarang={r.buyback.total}
          kemarin={k.buyback.total}
        />
      </div>

      {/* Baris 3: grafik */}
      <KartuCekFisik />
      <GrafikArusKas />

      {owner && (
        <div className="text-right">
          <button onClick={reset} className="text-xs text-ink-400 underline hover:text-rose-600">
            Reset data uji
          </button>
        </div>
      )}
    </div>
  )
}