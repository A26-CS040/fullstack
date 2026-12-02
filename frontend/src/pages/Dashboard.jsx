import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import GrafikArusKas from '../components/GrafikArusKas'
import KartuCekFisik from '../components/KartuCekFisik'
import KartuPerluDiperiksa from '../components/KartuPerluDiperiksa'
import Sparkline from '../components/Sparkline'
import { useAuth } from '../context/AuthContext'
import { useTransaksi } from '../context/TransaksiContext'
import { useApiData } from '../hooks/useApiData'
import { hariIniWIB, geserTeks } from '../utils/rekap'
import { rupiah, gram } from '../utils/format'

// Selisih dibanding kemarin dalam rupiah. Netral: naik atau turun belum tentu baik atau buruk.
const selisihKemarin = (sekarang, kemarin) => {
  const d = sekarang - kemarin
  if (d === 0) return 'sama dengan kemarin'
  return `${d > 0 ? '+' : '−'} ${rupiah(Math.abs(d))} dari kemarin`
}

// Saldo akhir tiap hari, dihitung mundur dari saldo hari ini memakai arus kas bersih harian
function deretSaldo(arus, saldoHariIni) {
  if (!arus?.length) return []
  const hasil = new Array(arus.length)
  let saldo = saldoHariIni
  for (let i = arus.length - 1; i >= 0; i--) {
    hasil[i] = saldo
    saldo -= arus[i].bersih
  }
  return hasil
}

function Angka({ judul, nilai, keterangan, tambahan }) {
  return (
    <div className="p-5">
      <p className="text-sm text-ink-500">{judul}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{nilai}</p>
      <p className="mt-1 text-xs text-ink-500">{keterangan}</p>
      {tambahan}
    </div>
  )
}

export default function Dashboard() {
  const { daftar, isiDataContoh, resetData } = useTransaksi()
  const { user } = useAuth()
  const owner = user?.peran === 'owner'

  const hari = hariIniWIB()
  const { data: r, galat: galatHariIni } = useApiData(`/rekap?tanggal=${hari}`)
  const { data: k, galat: galatKemarin } = useApiData(`/rekap?tanggal=${geserTeks(hari, -1)}`)
  const { data: arus } = useApiData('/rekap/arus-kas?hari=7')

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

  const saldo = deretSaldo(arus, r.saldoAkhir)
  const stokAkhir = r.stok.akhir
  const porsiBaru = stokAkhir.gram > 0 ? (stokAkhir.baru.gram / stokAkhir.gram) * 100 : 0

  return (
    <div className="space-y-5">
      {info && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{info}</div>}

      {/* Banner saat belum ada transaksi */}
      {daftar.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gold-50 px-5 py-4">
          <p className="text-sm text-gold-700">
            Belum ada transaksi. Catat lewat menu Penjualan, Buyback, atau Kas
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

      {/* Angka utama: saldo kas */}
      <section className="rounded-2xl bg-ink-900 p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-ink-300">Saldo kas hari ini</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight text-gold-300 tabular-nums sm:text-5xl">
              {rupiah(r.saldoAkhir)}
            </p>
            <p className="mt-2 text-sm text-ink-300">
              {selisihKemarin(r.saldoAkhir, k.saldoAkhir)} (kemarin {rupiah(k.saldoAkhir)})
            </p>
          </div>

          {saldo.length > 1 && (
            <div className="w-full sm:w-64">
              <Sparkline
                data={saldo}
                label={`Saldo kas 7 hari terakhir, dari ${rupiah(saldo[0])} menjadi ${rupiah(saldo[saldo.length - 1])}`}
                className="h-14 w-full text-gold-300"
              />
              <p className="mt-1 text-xs text-ink-400">Saldo kas, 7 hari terakhir</p>
            </div>
          )}
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-6 border-t border-white/10 pt-5">
          <div>
            <dt className="text-xs text-ink-400">Uang masuk hari ini</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">{rupiah(r.masuk)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-400">Uang keluar hari ini</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">{rupiah(r.keluar)}</dd>
          </div>
        </dl>
      </section>

      {/* Angka sekunder: satu baris, tanpa ikon */}
      <section className="grid divide-y divide-ink-100 rounded-2xl border border-ink-100 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Angka
          judul="Penjualan hari ini"
          nilai={rupiah(r.penjualan.total)}
          keterangan={`${r.penjualan.jumlah} transaksi · ${selisihKemarin(r.penjualan.total, k.penjualan.total)}`}
        />
        <Angka
          judul="Buyback hari ini"
          nilai={rupiah(r.buyback.total)}
          keterangan={`${r.buyback.jumlah} transaksi · ${selisihKemarin(r.buyback.total, k.buyback.total)}`}
        />
        <Angka
          judul="Stok tersedia"
          nilai={`${stokAkhir.item} item`}
          keterangan={`Berat total ${gram(stokAkhir.gram)}`}
          tambahan={
            <div className="mt-3">
              <div className="flex h-1.5 overflow-hidden rounded-full bg-ink-100">
                <div className="bg-gold-500" style={{ width: `${porsiBaru}%` }} />
                <div className="bg-ink-800" style={{ width: `${stokAkhir.gram > 0 ? 100 - porsiBaru : 0}%` }} />
              </div>
              <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-ink-500">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-gold-500" />
                  Baru {stokAkhir.baru.item} item
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-ink-800" />
                  Lama {stokAkhir.lama.item} item
                </span>
              </p>
            </div>
          }
        />
      </section>

      {/* Status: cek fisik dan transaksi yang perlu diperiksa */}
      <div className={`grid gap-4 ${owner ? 'lg:grid-cols-2' : ''}`}>
        <KartuCekFisik />
        {owner && <KartuPerluDiperiksa />}
      </div>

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