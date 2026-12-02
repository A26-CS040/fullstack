import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import NavbarLanding from '../components/NavbarLanding'
import banner from '../assets/banner-cahaya-alam.jpg'
import Sparkline from '../components/Sparkline'
import { fitur } from '../data/landing'

const langkah = [
  { judul: 'Catat transaksi', teks: 'Isi form penjualan, buyback, atau kas.' },
  { judul: 'Aplikasi menghitung', teks: 'Nominal, saldo kas, dan stok diperbarui otomatis.' },
  { judul: 'Cocokkan dengan toko', teks: 'Buka laporan harian, lalu lakukan cek fisik.' },
]

const anotasi = [
  {
    judul: 'Saldo kas',
    teks: 'Dihitung otomatis dari semua penjualan, buyback, dan kas masuk dan keluar. Tidak perlu menjumlah di buku.',
  },
  {
    judul: 'Stok tersedia',
    teks: 'Dipisah antara barang baru dan lama. Bertambah saat buyback, berkurang saat penjualan.',
  },
  {
    judul: 'Cek fisik',
    teks: 'Hasil hitung perhiasan dan uang di laci dibandingkan dengan buku, supaya selisih terlihat.',
  },
]

const peran = [
  {
    judul: 'Owner',
    teks: 'Mengatur harga dan potongan per kadar, melihat penanda transaksi yang perlu diperiksa, mencatat transaksi dan cek fisik, serta melihat laporan, riwayat, dan log aktivitas.',
  },
  {
    judul: 'Karyawan',
    teks: 'Mencatat penjualan, buyback, dan kas, melakukan cek fisik, serta melihat laporan dan riwayat. Tidak bisa mengubah pengaturan atau melihat penanda transaksi.',
  },
]

// Angka dummy (juta rupiah): 7 hari terakhir. Selisih hari terakhir = 38,45 - 36,6 = 1,85 juta.
const SALDO = [33.9, 34.8, 33.6, 35.2, 36.1, 36.6, 38.45]

function Penanda({ n }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-5 shrink-0 place-items-center rounded-full bg-gold-500 text-[11px] font-bold text-ink-900"
    >
      {n}
    </span>
  )
}

// Contoh tampilan Dashboard dengan data dummy. Bukan tangkapan layar asli.
function ContohTampilan() {
  return (
    <div className="space-y-3" aria-label="Contoh tampilan Dashboard dengan data dummy">
      <div className="rounded-2xl bg-ink-900 p-6 text-white">
        <div className="flex items-center gap-2">
          <Penanda n={1} />
          <p className="text-sm text-ink-300">Saldo kas hari ini</p>
        </div>
        <p className="mt-2 text-4xl font-semibold tracking-tight text-gold-300 tabular-nums">
          Rp 38.450.000
        </p>
        <p className="mt-1 text-sm text-ink-300">+ Rp 1.850.000 dari kemarin</p>
        <Sparkline
          data={SALDO}
          label="Contoh grafik saldo kas 7 hari terakhir"
          className="mt-4 h-12 w-full text-gold-300"
        />
        <p className="mt-1 text-xs text-ink-400">Saldo kas, 7 hari terakhir</p>
      </div>

      <div className="grid divide-y divide-ink-100 rounded-2xl border border-ink-100 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-sm text-ink-500">Penjualan hari ini</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">Rp 12.750.000</p>
          <p className="mt-1 text-xs text-ink-500">4 transaksi</p>
        </div>
        <div className="p-5">
          <p className="text-sm text-ink-500">Buyback hari ini</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">Rp 3.900.000</p>
          <p className="mt-1 text-xs text-ink-500">2 transaksi</p>
        </div>
        <div className="p-5">
          <div className="flex items-center gap-2">
            <Penanda n={2} />
            <p className="text-sm text-ink-500">Stok tersedia</p>
          </div>
          <p className="mt-1 text-xl font-semibold tabular-nums">128 item</p>
          <p className="mt-1 text-xs text-ink-500">Baru 96 item · Lama 32 item</p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
        <Penanda n={3} />
        <div>
          <p className="text-sm font-semibold">Cek fisik hari ini cocok (09.15 WIB)</p>
          <p className="mt-0.5 text-xs text-ink-500">Kas dan seluruh perhiasan sesuai dengan buku.</p>
        </div>
      </div>

      <p className="text-center text-xs text-ink-500">Contoh tampilan · data dummy</p>
    </div>
  )
}

export default function Landing() {
  const { user } = useAuth()
  const tujuan = user ? '/app' : '/masuk'

  return (
    <div className="bg-paper">
      <NavbarLanding user={user} />

      {/* Hero: teks saja */}
      <section className="bg-ink-900">
        <div className="mx-auto max-w-6xl px-6 pb-20 pt-16 lg:pb-28 lg:pt-24">
          <p className="text-sm text-gold-300">Toko Emas Cahaya Alam</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            Tak perlu lagi hitung kas dan stok di buku.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-ink-300">
            Aplikasi pembukuan untuk pemilik dan karyawan toko emas. Catat penjualan, buyback, dan kas
            di satu tempat. Saldo kas, stok perhiasan, dan laporan harian terhitung otomatis.
          </p>

                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              to={tujuan}
              className="rounded-xl bg-gold-500 px-6 py-3 font-semibold text-ink-900 transition hover:bg-gold-300"
            >
              {user ? 'Buka aplikasi' : 'Masuk ke aplikasi'}
            </Link>
            <a
              href="#tampilan"
              className="text-sm font-medium text-ink-300 underline-offset-4 transition hover:text-white hover:underline"
            >
              Lihat tampilan aplikasi →
            </a>
          </div>

          {/* Banner toko */}
          <img
            src={banner}
            alt="Toko Emas Cahaya Alam: logo toko dan contoh perhiasan emas"
            width="960"
            height="366"
            className="mt-12 h-auto w-full max-w-4xl rounded-2xl border border-white/10"
          />
        </div>
      </section>

      {/* Contoh tampilan dengan tiga anotasi */}
      <section id="tampilan" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
        <h2 className="max-w-xl text-3xl font-semibold tracking-tight">Satu layar untuk kas dan stok</h2>
        <p className="mt-3 max-w-xl text-ink-500">
          Dashboard menampilkan saldo kas lebih dulu, lalu angka pendukungnya.
        </p>

        <div className="mt-10 grid gap-10 lg:grid-cols-5 lg:items-start">
          <div className="lg:col-span-3">
            <ContohTampilan />
          </div>

          <ol className="space-y-7 lg:col-span-2">
            {anotasi.map((a, i) => (
              <li key={a.judul} className="flex gap-3">
                <Penanda n={i + 1} />
                <div>
                  <p className="font-semibold">{a.judul}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-500">{a.teks}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Fitur: daftar polos */}
      <section id="fitur" className="scroll-mt-20 border-t border-ink-100 bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-xl text-3xl font-semibold tracking-tight">Yang dikerjakan aplikasi</h2>

          <dl className="mt-10 grid sm:grid-cols-2 sm:gap-x-12">
            {fitur.map((f) => (
              <div key={f.id} id={`fitur-${f.id}`} className="scroll-mt-24 border-t border-ink-100 py-5">
                <dt className="font-semibold">{f.judul}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-ink-500">{f.teks}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Cara kerja: tiga langkah teks biasa */}
      <section id="cara-kerja" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
        <h2 className="max-w-xl text-3xl font-semibold tracking-tight">Cara kerja</h2>

        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {langkah.map((l, i) => (
            <li key={l.judul} className="border-t border-ink-100 pt-5">
              <p className="text-sm text-ink-500">Langkah {i + 1}</p>
              <p className="mt-1 font-semibold">{l.judul}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-500">{l.teks}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Peran pengguna dan tentang proyek */}
      <section className="border-t border-ink-100 bg-white py-20">
        <div className="mx-auto grid max-w-6xl gap-14 px-6 lg:grid-cols-2">
          <div id="peran" className="scroll-mt-24">
            <h2 className="text-3xl font-semibold tracking-tight">Peran pengguna</h2>
            <dl className="mt-8">
              {peran.map((p) => (
                <div key={p.judul} className="border-t border-ink-100 py-5">
                  <dt className="font-semibold">{p.judul}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-ink-500">{p.teks}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div id="tentang" className="scroll-mt-24">
            <h2 className="text-3xl font-semibold tracking-tight">Tentang proyek</h2>
            <div className="mt-8 space-y-4 border-t border-ink-100 pt-5 text-sm leading-relaxed text-ink-500">
              <p>
                Dibuat oleh Tim A26-CS040 sebagai proyek Capstone Asah 2026 (led by Dicoding, supported by
                GoTo) untuk UMKM Toko Emas Cahaya Alam.
              </p>
              <p>
                Berstatus prototipe (MVP) untuk demonstrasi dan validasi. Seluruh data yang tampil adalah
                data dummy, dan aplikasi belum untuk operasional sehari-hari. Tidak ada integrasi payment
                gateway.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Ajakan */}
      <section className="border-t border-ink-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-14">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Coba catat satu transaksi.</h2>
            <p className="mt-1 text-ink-500">Masuk dengan akun yang diberikan owner toko.</p>
          </div>
          <Link
            to={tujuan}
            className="rounded-xl bg-ink-900 px-6 py-3 font-semibold text-gold-300 transition hover:bg-ink-700"
          >
            {user ? 'Buka aplikasi' : 'Masuk ke aplikasi'}
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ink-100 py-8 text-center text-xs text-ink-500">
        <p>Toko Emas Cahaya Alam · Prototipe MVP, Capstone Asah 2026 · Tim A26-CS040</p>
        <p className="mt-1">Data yang ditampilkan adalah data dummy. Belum untuk operasional sehari-hari.</p>
      </footer>
    </div>
  )
}