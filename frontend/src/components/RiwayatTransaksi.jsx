import { Fragment, useState } from 'react'
import { Search } from 'lucide-react'
import { useTransaksi } from '../context/TransaksiContext'
import { jenisTransaksi } from '../utils/jenis'
import { keTeks } from '../utils/rekap'
import { rupiah, gram } from '../utils/format'

const filterJenis = [
  ['semua', 'Semua'],
  ['penjualan', 'Penjualan'],
  ['buyback', 'Buyback'],
  ['kas_masuk', 'Kas masuk'],
  ['kas_keluar', 'Kas keluar'],
]

const tglJam = (iso) => {
  const d = new Date(iso)
  return {
    tgl: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
    jam: d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  }
}

// Baris rincian yang ditampilkan saat satu transaksi dibuka
function Detail({ t }) {
  const r = t.rincian ?? {}
  let baris

  if (t.jenis === 'penjualan') {
    baris = [
      t.kodeStok && ['Kode stok', t.kodeStok],
      r.harga != null && ['Harga per gram', rupiah(r.harga)],
      r.nilaiEmas != null && ['Nilai emas', rupiah(r.nilaiEmas)],
      r.ongkos != null && ['Ongkos bikin per gram', rupiah(r.ongkos)],
      r.totalOngkos != null && ['Total ongkos bikin', rupiah(r.totalOngkos)],
      t.noSurat && ['No. surat emas', t.noSurat],
    ]
  } else if (t.jenis === 'buyback') {
    baris = [
      r.beratSurat > 0 && ['Berat di surat emas', gram(r.beratSurat)],
      r.hargaLama != null && ['Harga barang lama per gram', rupiah(r.hargaLama)],
      r.potonganPerGram != null && ['Potongan standar per gram', rupiah(r.potonganPerGram)],
      r.potonganStandar != null && ['Total potongan standar', rupiah(r.potonganStandar)],
      r.potonganTambahan != null && ['Potongan tambahan', rupiah(r.potonganTambahan)],
      r.kondisi && ['Kondisi emas', r.kondisi],
      r.catatan && ['Catatan', r.catatan],
      t.noSurat && ['No. surat emas', t.noSurat],
    ]
  } else {
    baris = [t.kategoriKas && ['Kategori', t.kategoriKas], t.catatan && ['Catatan', t.catatan]]
  }
  if (t.jenis === 'penjualan' || t.jenis === 'buyback') {
    baris.push(
      t.metodePembayaran && ['Pembayaran', 'Tunai'],
      r.totalHitung != null && ['Harga hasil hitung', rupiah(r.totalHitung)],
      r.totalAkhir != null && r.totalAkhir !== r.totalHitung && ['Harga akhir disesuaikan', rupiah(r.totalAkhir)],
      t.uangDiterima != null && ['Uang diterima', rupiah(t.uangDiterima)],
      t.uangDiterima != null && ['Kembalian', rupiah(t.uangDiterima - t.total)],
    )
  }
  baris = baris.filter(Boolean)

  if (baris.length === 0) {
    return <p className="text-sm text-ink-400">Tidak ada rincian tambahan.</p>
  }
  return (
    <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
      {baris.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4">
          <dt className="text-ink-500">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function RiwayatTransaksi() {
  const { daftar } = useTransaksi()
  const [jenis, setJenis] = useState('semua')
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [q, setQ] = useState('')
  const [dibuka, setDibuka] = useState(null)
  const [batas, setBatas] = useState(20)

  const kata = q.trim().toLowerCase()
  const tampil = daftar
    .filter((t) => {
      if (jenis !== 'semua' && t.jenis !== jenis) return false
      const tgl = keTeks(new Date(t.waktu))
      if (dari && tgl < dari) return false
      if (sampai && tgl > sampai) return false
      if (kata) {
        const teks = [t.nama, t.kodeStok, t.noSurat, t.catatan, t.rincian?.catatan, t.kategoriKas]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!teks.includes(kata)) return false
      }
      return true
    })
    .sort((a, b) => new Date(b.waktu) - new Date(a.waktu))

  const jumlah = (masuk) =>
    tampil.filter((t) => jenisTransaksi[t.jenis]?.masuk === masuk).reduce((a, t) => a + t.total, 0)

  const adaFilter = jenis !== 'semua' || dari || sampai || kata
  const bersihkan = () => {
    setJenis('semua')
    setDari('')
    setSampai('')
    setQ('')
  }

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-6">
      {/* Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap rounded-xl bg-ink-50 p-1">
          {filterJenis.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setJenis(id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                jenis === id ? 'bg-ink-900 text-gold-300' : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama, kode, atau catatan..."
            className="w-64 rounded-xl border border-ink-200 bg-ink-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-ink-500">Tanggal</span>
        <input
          type="date" value={dari} onChange={(e) => setDari(e.target.value)}
          className="rounded-xl border border-ink-200 bg-white px-3 py-1.5 outline-none focus:border-gold-500"
        />
        <span className="text-ink-400">sampai</span>
        <input
          type="date" value={sampai} onChange={(e) => setSampai(e.target.value)}
          className="rounded-xl border border-ink-200 bg-white px-3 py-1.5 outline-none focus:border-gold-500"
        />
        {adaFilter && (
          <button onClick={bersihkan} className="text-gold-700 underline hover:text-gold-600">
            Hapus filter
          </button>
        )}
      </div>

      <p className="mt-5 text-sm text-ink-500">
        {tampil.length} transaksi · Masuk{' '}
        <span className="font-medium text-emerald-700">{rupiah(jumlah(true))}</span> · Keluar{' '}
        <span className="font-medium text-rose-700">{rupiah(jumlah(false))}</span>
      </p>

      {/* Tabel */}
      {tampil.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400">
          {daftar.length === 0 ? 'Belum ada transaksi.' : 'Tidak ada transaksi yang cocok dengan filter.'}
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
                <th className="pb-3 font-medium">Waktu</th>
                <th className="pb-3 font-medium">Jenis</th>
                <th className="pb-3 font-medium">Keterangan</th>
                <th className="pb-3 text-right font-medium">Berat</th>
                <th className="pb-3 text-right font-medium">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {tampil.slice(0, batas).map((t) => {
                const { label, masuk } = jenisTransaksi[t.jenis]
                const w = tglJam(t.waktu)
                const buka = dibuka === t.id
                return (
                  <Fragment key={t.id}>
                    <tr
                      onClick={() => setDibuka(buka ? null : t.id)}
                      className="cursor-pointer transition hover:bg-ink-50"
                    >
                      <td className="py-3">
                        <p className="font-medium">{w.tgl}</p>
                        <p className="text-xs text-ink-400">{w.jam}</p>
                      </td>
                      <td className="py-3">{label}</td>
                      <td className="py-3 font-medium">{t.nama}</td>
                      <td className="py-3 text-right text-ink-500">{t.berat ? gram(t.berat) : '—'}</td>
                      <td className={`py-3 text-right font-semibold ${masuk ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {masuk ? '+' : '−'} {rupiah(t.total)}
                      </td>
                    </tr>
                    {buka && (
                      <tr className="bg-ink-50">
                        <td colSpan={5} className="px-4 py-4">
                          <Detail t={t} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>

          {tampil.length > batas && (
            <button
              onClick={() => setBatas(batas + 20)}
              className="mt-4 w-full rounded-xl border border-ink-200 py-2.5 text-sm font-medium text-ink-700 transition hover:border-gold-500"
            >
              Tampilkan lebih banyak ({tampil.length - batas} lagi)
            </button>
          )}
        </div>
      )}
    </div>
  )
}