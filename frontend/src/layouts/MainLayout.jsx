import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import NavAtas from '../components/NavAtas'
import RailSamping from '../components/RailSamping'
import ErrorBoundary from '../components/ErrorBoundary'
import { LayarMemuat, LayarGalat } from '../components/Memuat'
import { useAuth } from '../context/AuthContext'
import { usePengaturan } from '../context/PengaturanContext'
import { useTransaksi } from '../context/TransaksiContext'
import { hariIniWIB, labelTanggal } from '../utils/rekap'

// [nama menu, judul besar]
const halaman = {
  '/app': ['Dashboard', 'Ringkasan toko'],
  '/app/transaksi': ['Transaksi', 'Catat transaksi'],
  '/app/stok': ['Stok', 'Stok perhiasan'],
  '/app/laporan': ['Laporan', 'Laporan harian'],
  '/app/cek-fisik': ['Cek Fisik', 'Cek fisik harian'],
  '/app/riwayat': ['Riwayat', 'Riwayat dan log aktivitas'],
  '/app/pengaturan': ['Pengaturan', 'Harga dan potongan'],
}

function JudulHalaman() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const [menu, judul] = halaman[pathname.replace(/\/$/, '')] ?? ['Halaman', 'Halaman']
  const tanggal = labelTanggal(hariIniWIB(), {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-8">
      <div>
        <p className="text-xs text-ink-400">
          Cahaya Alam <span className="mx-1">/</span> {menu}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{judul}</h1>
        <p className="mt-1 text-sm text-ink-500">Selamat datang, {user.nama}</p>
      </div>

      <div className="flex items-center gap-3">
        <span className="rounded-full border border-ink-100 bg-white px-4 py-2 text-sm text-ink-500">
          {tanggal}
        </span>
        {pathname !== '/app/transaksi' && (
          <Link
            to="/app/transaksi"
            className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-medium text-gold-300 transition hover:bg-ink-700"
          >
            <Plus size={16} /> Catat transaksi
          </Link>
        )}
      </div>
    </div>
  )
}

export default function MainLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { keluar } = useAuth()
  const p = usePengaturan()
  const t = useTransaksi()

  // Halaman baru tampil setelah pengaturan, stok, dan transaksi selesai dimuat dari server
  if (!(p.siap && t.siap)) {
    const galat = p.galat || t.galat
    if (!galat) return <LayarMemuat pesan="Memuat data toko..." />
    return (
      <LayarGalat
        pesan={galat}
        onCoba={() => {
          p.cobaLagi()
          t.cobaLagi()
        }}
        onKeluar={() => {
          navigate('/', { replace: true })
          keluar()
        }}
      />
    )
  }

  return (
    <div className="min-h-screen">
      <NavAtas />
      <RailSamping />

      {/* lg:pl-20 memberi ruang agar isi tidak tertutup sidebar ikon */}
      <div className="lg:pl-20">
        <main className="mx-auto max-w-[88rem] px-4 pb-12 sm:px-6 lg:px-8">
          <JudulHalaman />
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}