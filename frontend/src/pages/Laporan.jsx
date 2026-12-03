import { useState } from 'react'
import { ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react'
import { useApiData } from '../hooks/useApiData'
import { useAuth } from '../context/AuthContext'
import PanelPerluDiperiksa from '../components/PanelPerluDiperiksa'
import { hariIniWIB, geserTeks, labelTanggal } from '../utils/rekap'
import { rupiah, gram } from '../utils/format'

const namaJenis = {
  penjualan: 'Penjualan',
  buyback: 'Buyback',
  kas_masuk: 'Kas masuk',
  kas_keluar: 'Kas keluar',
}
const jenisMasuk = (j) => j === 'penjualan' || j === 'kas_masuk'

export default function Laporan() {
  const hari = hariIniWIB()
  const { user } = useAuth()
  const owner = user?.peran === 'owner'
  const [teks, setTeks] = useState(hari)
  const { data: r, galat, memuat } = useApiData(`/rekap?tanggal=${teks}`)

  const hariIni = teks === hari
  const geser = (n) => setTeks(geserTeks(teks, n))
  const pilihTanggal = (e) => {
    if (e.target.value) setTeks(e.target.value) // abaikan jika dikosongkan
  }

  const judulTanggal = labelTanggal(teks, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="space-y-6">
      {/* Pemilih tanggal */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Laporan harian</h2>
          <p className="text-sm text-ink-500">{judulTanggal}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => geser(-1)}
            className="grid size-10 place-items-center rounded-xl border border-ink-200 transition hover:border-gold-500"
            aria-label="Hari sebelumnya"
          >
            <ChevronLeft size={18} />
          </button>
          <input
            type="date" value={teks} max={hari} onChange={pilihTanggal}
            className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm outline-none focus:border-gold-500"
          />
          <button
            onClick={() => geser(1)} disabled={hariIni}
            className="grid size-10 place-items-center rounded-xl border border-ink-200 transition hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Hari berikutnya"
          >
            <ChevronRight size={18} />
          </button>
          {!hariIni && (
            <button
              onClick={() => setTeks(hari)}
              className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-medium text-gold-300 transition hover:bg-ink-700"
            >
              Hari ini
            </button>
          )}
        </div>
      </div>

      {galat && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{galat}</div>}

            {owner && <PanelPerluDiperiksa tanggal={teks} />}

      {!r ? (
        !galat && <p className="text-sm text-ink-400">Memuat laporan...</p>
      ) : (
        <LaporanIsi r={r} redup={memuat} />
      )}
    </div>
  )
}

function LaporanIsi({ r, redup }) {
  const rincian = [
    ['Penjualan', r.penjualan, true, true],
    ['Kas masuk lainnya', r.kasMasuk, true, false],
    ['Buyback', r.buyback, false, true],
    ['Kas keluar lainnya', r.kasKeluar, false, false],
  ]

  const stokCocok = r.stok.awal.item + r.stok.masuk.item - r.stok.keluar.item === r.stok.akhir.item

  return (
    <div className={`space-y-6 transition ${redup ? 'opacity-60' : ''}`}>
      {/* Ringkasan kas */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <p className="text-sm text-ink-500">Saldo awal</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{rupiah(r.saldoAwal)}</p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <p className="text-sm text-ink-500">Uang masuk</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-700">+ {rupiah(r.masuk)}</p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <p className="text-sm text-ink-500">Uang keluar</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-rose-700">− {rupiah(r.keluar)}</p>
        </div>
        <div className="rounded-2xl bg-ink-900 p-6 text-white">
          <p className="text-sm text-ink-300">Saldo akhir</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-gold-300">{rupiah(r.saldoAkhir)}</p>
        </div>
      </div>
      <p className="-mt-2 text-xs text-ink-400">
        Saldo akhir = saldo awal {rupiah(r.saldoAwal)} + masuk {rupiah(r.masuk)} − keluar {rupiah(r.keluar)}
      </p>

      <p className="mt-2 text-xs text-ink-500">Seluruh transaksi dicatat sebagai uang tunai.</p>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Rincian kas */}
        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <h3 className="text-base font-semibold">Rincian arus kas</h3>
          <table className="mt-4 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
                <th className="pb-3 font-medium">Jenis</th>
                <th className="pb-3 text-right font-medium">Jumlah</th>
                <th className="pb-3 text-right font-medium">Berat</th>
                <th className="pb-3 text-right font-medium">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {rincian.map(([nama, d, masuk, adaBerat]) => (
                <tr key={nama}>
                  <td className="py-3 font-medium">{nama}</td>
                  <td className="py-3 text-right text-ink-500">{d.jumlah}</td>
                  <td className="py-3 text-right text-ink-500">{adaBerat ? gram(d.gram) : '—'}</td>
                  <td className={`py-3 text-right font-medium ${masuk ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {masuk ? '+' : '−'} {rupiah(d.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mutasi stok */}
        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Mutasi stok perhiasan</h3>
            {stokCocok && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 size={14} /> Hitungan cocok
              </span>
            )}
          </div>
          <table className="mt-4 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
                <th className="pb-3 font-medium">Keterangan</th>
                <th className="pb-3 text-right font-medium">Item</th>
                <th className="pb-3 text-right font-medium">Berat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              <tr>
                <td className="py-3 font-medium">Stok awal hari</td>
                <td className="py-3 text-right">{r.stok.awal.item}</td>
                <td className="py-3 text-right text-ink-500">{gram(r.stok.awal.gram)}</td>
              </tr>
              <tr>
                <td className="py-3">+ Masuk (buyback dan barang baru)</td>
                <td className="py-3 text-right text-emerald-700">+ {r.stok.masuk.item}</td>
                <td className="py-3 text-right text-ink-500">{gram(r.stok.masuk.gram)}</td>
              </tr>
              <tr>
                <td className="py-3">− Keluar (terjual)</td>
                <td className="py-3 text-right text-rose-700">− {r.stok.keluar.item}</td>
                <td className="py-3 text-right text-ink-500">{gram(r.stok.keluar.gram)}</td>
              </tr>
              <tr className="bg-ink-50">
                <td className="py-3 pl-2 font-semibold">Stok akhir hari</td>
                <td className="py-3 text-right font-semibold">{r.stok.akhir.item}</td>
                <td className="py-3 pr-2 text-right font-semibold">{gram(r.stok.akhir.gram)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-3 text-xs text-ink-400">
            Dari stok akhir: barang baru {r.stok.akhir.baru.item} item ({gram(r.stok.akhir.baru.gram)}),
            barang lama {r.stok.akhir.lama.item} item ({gram(r.stok.akhir.lama.gram)}).
          </p>
        </div>
      </div>

      {/* Daftar transaksi hari itu */}
      <div className="rounded-2xl border border-ink-100 bg-white p-6">
        <h3 className="text-base font-semibold">Transaksi pada tanggal ini ({r.transaksi.length})</h3>

        {r.transaksi.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">
            Tidak ada transaksi pada tanggal ini.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
                  <th className="pb-3 font-medium">Jam</th>
                  <th className="pb-3 font-medium">Jenis</th>
                  <th className="pb-3 font-medium">Perhiasan / keterangan</th>
                  <th className="pb-3 text-right font-medium">Berat</th>
                  <th className="pb-3 text-right font-medium">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {r.transaksi.map((t) => {
                  const masuk = jenisMasuk(t.jenis)
                  return (
                    <tr key={t.id}>
                      <td className="py-3 text-ink-500">
                        {new Date(t.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3">{namaJenis[t.jenis]}</td>
                      <td className="py-3 font-medium">{t.nama}</td>
                      <td className="py-3 text-right text-ink-500">{t.berat ? gram(t.berat) : '—'}</td>
                      <td className={`py-3 text-right font-semibold ${masuk ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {masuk ? '+' : '−'} {rupiah(t.total)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}