import { Link } from 'react-router-dom'
import {
  ShoppingBag, Repeat, Gem, FileText, History, Settings, ArrowRight, TrendingUp,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import TombolTema from '../components/TombolTema'

const fitur = [
  {
    ikon: ShoppingBag,
    judul: 'Catat penjualan',
    teks: 'Pilih perhiasan dari stok. Total termasuk ongkos bikin untuk barang baru terhitung otomatis.',
  },
  {
    ikon: Repeat,
    judul: 'Hitung buyback otomatis',
    teks: 'Potongan standar per gram dan potongan tambahan untuk emas rusak atau bagian hilang langsung terhitung.',
  },
  {
    ikon: Gem,
    judul: 'Stok barang baru dan lama',
    teks: 'Stok bertambah saat buyback dan berkurang saat penjualan, dengan kategori baru dan lama terpisah.',
  },
  {
    ikon: FileText,
    judul: 'Laporan harian otomatis',
    teks: 'Saldo awal, uang masuk dan keluar, saldo akhir, serta mutasi stok tersusun sendiri untuk tiap tanggal.',
  },
  {
    ikon: History,
    judul: 'Riwayat dan log aktivitas',
    teks: 'Semua transaksi bisa dicari dan disaring. Log mencatat siapa mengerjakan apa dan kapan.',
  },
  {
    ikon: Settings,
    judul: 'Harga mudah disesuaikan',
    teks: 'Owner bisa mengubah harga per gram dan potongan buyback mengikuti standar pasar.',
  },
]

const langkah = [
  { no: '1', judul: 'Catat transaksi', teks: 'Isi form penjualan, buyback, atau kas dalam hitungan detik.' },
  { no: '2', judul: 'Sistem menghitung', teks: 'Nominal, saldo kas, dan stok diperbarui otomatis tanpa hitung manual.' },
  { no: '3', judul: 'Lihat laporan', teks: 'Buka laporan harian dan cocokkan dengan kondisi toko.' },
]

function Navbar({ user }) {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
      <Link to="/" className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-gold-500 font-bold text-ink-900">
          CA
        </div>
        <span className="font-semibold text-white">Cahaya Alam</span>
      </Link>

      <nav className="flex items-center gap-4 text-sm sm:gap-6">
        <a href="#fitur" className="hidden text-ink-300 transition hover:text-white sm:block">Fitur</a>
        <a href="#alur" className="hidden text-ink-300 transition hover:text-white sm:block">Cara kerja</a>
        <TombolTema className="border-white/20 text-ink-300 hover:border-gold-300 hover:text-gold-300" />
        <Link
          to={user ? '/app' : '/masuk'}
          className="rounded-xl bg-gold-500 px-5 py-2.5 font-semibold text-ink-900 transition hover:bg-gold-300"
        >
          {user ? 'Buka aplikasi' : 'Masuk'}
        </Link>
      </nav>
    </header>
  )
}

// Contoh tampilan (data dummy)
function ContohTampilan() {
  const batang = [40, 62, 48, 75, 58, 88, 70]
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <div className="rounded-2xl bg-ink-900 p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-ink-300">Saldo kas hari ini</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-gold-500/15 px-2.5 py-1 text-xs font-medium text-gold-300">
            <TrendingUp size={14} /> +9,2%
          </span>
        </div>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-gold-300">Rp 38.450.000</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/5 p-3">
            <p className="text-xs text-ink-400">Uang masuk</p>
            <p className="mt-1 font-semibold text-white">Rp 12.750.000</p>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <p className="text-xs text-ink-400">Uang keluar</p>
            <p className="mt-1 font-semibold text-white">Rp 3.900.000</p>
          </div>
        </div>

        <div className="mt-5 flex h-24 items-end gap-2">
          {batang.map((t, i) => (
            <div key={i} className="flex-1 rounded-t-md bg-gold-500/80" style={{ height: `${t}%` }} />
          ))}
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-ink-400">Contoh tampilan · data dummy</p>
    </div>
  )
}

export default function Landing() {
  const { user } = useAuth()

  return (
    <div className="bg-paper">
      {/* Hero */}
      <section className="bg-ink-900">
        <Navbar user={user} />

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-10 lg:grid-cols-2 lg:pb-28 lg:pt-16">
          <div>
            <span className="inline-block rounded-full bg-gold-500/15 px-3 py-1 text-xs font-medium text-gold-300">
              Pembukuan digital untuk toko emas
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
              Tak perlu lagi hitung <span className="text-gold-300">kas dan stok</span> di buku.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-ink-300">
              Catat penjualan, buyback, dan kas di satu tempat. Saldo kas, stok perhiasan, dan
              laporan harian terhitung otomatis sehingga selisih lebih mudah ditemukan.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={user ? '/app' : '/masuk'}
                className="inline-flex items-center gap-2 rounded-xl bg-gold-500 px-6 py-3 font-semibold text-ink-900 transition hover:bg-gold-300"
              >
                {user ? 'Buka aplikasi' : 'Masuk ke aplikasi'} <ArrowRight size={18} />
              </Link>
              <a
                href="#fitur"
                className="rounded-xl border border-white/20 px-6 py-3 font-medium text-white transition hover:border-gold-300 hover:text-gold-300"
              >
                Lihat fitur
              </a>
            </div>
          </div>

          <ContohTampilan />
        </div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="mx-auto max-w-6xl scroll-mt-4 px-6 py-20">
        <p className="text-sm font-medium text-gold-600">Fitur</p>
        <h2 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight">
          Semua yang dibutuhkan untuk pembukuan harian toko
        </h2>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {fitur.map(({ ikon: Ikon, judul, teks }) => (
            <div key={judul} className="rounded-2xl border border-ink-100 bg-white p-6">
              <div className="grid size-11 place-items-center rounded-xl bg-gold-50 text-gold-600">
                <Ikon size={20} />
              </div>
              <h3 className="mt-5 font-semibold">{judul}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{teks}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cara kerja */}
      <section id="alur" className="scroll-mt-4 bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-sm font-medium text-gold-600">Cara kerja</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Tiga langkah sederhana</h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {langkah.map((l) => (
              <div key={l.no} className="rounded-2xl bg-paper p-6">
                <div className="grid size-10 place-items-center rounded-full bg-ink-900 font-semibold text-gold-300">
                  {l.no}
                </div>
                <h3 className="mt-4 font-semibold">{l.judul}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{l.teks}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ajakan */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="rounded-3xl bg-ink-900 px-8 py-14 text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-white">
            Siap mencoba pembukuan digital?
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-ink-300">
            Masuk dengan akun yang diberikan owner, lalu coba catat satu transaksi.
          </p>
          <Link
            to={user ? '/app' : '/masuk'}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gold-500 px-6 py-3 font-semibold text-ink-900 transition hover:bg-gold-300"
          >
            {user ? 'Buka aplikasi' : 'Masuk ke aplikasi'} <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ink-100 py-8 text-center text-xs text-ink-400">
        <p>Toko Emas Cahaya Alam · Prototipe MVP, Capstone Asah 2026 · Tim A26-CS040</p>
        <p className="mt-1">Data yang ditampilkan adalah data dummy. Belum untuk operasional sehari-hari.</p>
      </footer>
    </div>
  )
}