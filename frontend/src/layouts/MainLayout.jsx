import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, Plus } from 'lucide-react'
import Sidebar from '../components/Sidebar'
import BarAtas from '../components/BarAtas'
import ErrorBoundary from '../components/ErrorBoundary'
import { LayarMemuat, LayarGalat } from '../components/Memuat'
import { useAuth } from '../context/AuthContext'
import { usePengaturan } from '../context/PengaturanContext'
import { useTransaksi } from '../context/TransaksiContext'
import { useSidebar } from '../hooks/useSidebar'
import { jenisTransaksi } from '../utils/jenis'
import { hariIniWIB, labelTanggal } from '../utils/rekap'

// [nama menu, judul besar]
const halaman = {
  '/app': ['Dashboard', 'Ringkasan toko'],
  '/app/chatbot': ['Chatbot AI', 'Tanya Data GoldTrack'],
  '/app/penjualan': ['Penjualan', 'Catat penjualan'],
  '/app/buyback': ['Buyback', 'Catat buyback'],
  '/app/kas-masuk': ['Kas masuk', 'Catat kas masuk'],
  '/app/kas-keluar': ['Kas keluar', 'Catat kas keluar'],
  '/app/stok': ['Stok', 'Stok perhiasan'],
  '/app/laporan': ['Laporan', 'Laporan harian'],

  '/app/riwayat': ['Riwayat', 'Riwayat dan log aktivitas'],
  '/app/pengaturan': ['Pengaturan', 'Harga dan ongkos per kadar'],
}

const infoHalaman = (pathname) => halaman[pathname.replace(/\/$/, '')] ?? ['Halaman', 'Halaman']

// Tombol "Catat" dengan pilihan jenis transaksi. Tidak tampil di halaman pencatatan itu sendiri.
function TombolCatat({ pathname }) {
  const [buka, setBuka] = useState(false)
  const area = useRef(null)

  useEffect(() => {
    if (!buka) return
    const luar = (e) => {
      if (!area.current?.contains(e.target)) setBuka(false)
    }
    const esc = (e) => {
      if (e.key === 'Escape') setBuka(false)
    }
    document.addEventListener('pointerdown', luar)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', luar)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  if (Object.values(jenisTransaksi).some((j) => j.path === pathname)) return null

  return (
    <div ref={area} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={buka}
        onClick={() => setBuka((b) => !b)}
        className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-medium text-gold-300 transition hover:bg-ink-700"
      >
        <Plus size={16} /> Catat
        <ChevronDown size={15} className={`transition ${buka ? 'rotate-180' : ''}`} />
      </button>

      {buka && (
        <div
          role="menu"
          aria-label="Catat transaksi"
          className="absolute right-0 top-full z-40 mt-2 w-52 rounded-xl border border-ink-100 bg-white p-1.5 shadow-lg"
        >
          {Object.entries(jenisTransaksi).map(([id, { label, ikon: Ikon, path }]) => (
            <Link
              key={id}
              role="menuitem"
              to={path}
              onClick={() => setBuka(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition hover:bg-ink-50 focus-visible:bg-ink-50 focus-visible:outline-none"
            >
              <Ikon size={16} className="text-ink-500" /> {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function JudulHalaman({ judul, pathname }) {
  const tanggal = labelTanggal(hariIniWIB(), {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-6 lg:pt-8">
      <h1 className="text-3xl font-semibold tracking-tight">{judul}</h1>

      <div className="flex items-center gap-3">
        <span className="rounded-full border border-ink-100 bg-white px-4 py-2 text-sm text-ink-500">
          {tanggal}
        </span>
        <TombolCatat pathname={pathname} />
      </div>
    </div>
  )
}

// Pegangan di tepi kiri layar kecil: ketuk atau geser ke kanan untuk membuka menu
function PeganganMenu({ onBuka }) {
  const awal = useRef(null)

  return (
    <button
      type="button"
      aria-label="Buka menu (ketuk atau geser ke kanan)"
      onClick={onBuka}
      onTouchStart={(e) => {
        awal.current = e.touches[0].clientX
      }}
      onTouchMove={(e) => {
        if (awal.current !== null && e.touches[0].clientX - awal.current > 24) {
          awal.current = null
          onBuka()
        }
      }}
      className="fixed left-0 top-1/2 z-30 grid h-24 w-4 -translate-y-1/2 place-items-center lg:hidden"
    >
      <span className="h-14 w-1.5 rounded-full bg-ink-300" />
    </button>
  )
}

export default function MainLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { keluar } = useAuth()
  const p = usePengaturan()
  const t = useTransaksi()
  const sidebar = useSidebar()
  const [terbuka, setTerbuka] = useState(false) // laci menu di layar kecil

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

  const [menu, judul] = infoHalaman(pathname)
  const tutup = () => setTerbuka(false)

  return (
    <div className="flex min-h-screen">
      <Sidebar {...sidebar} terbuka={terbuka} tutup={tutup} />

      {/* Latar gelap saat laci terbuka (layar kecil) */}
      <div
        aria-hidden="true"
        onClick={tutup}
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 lg:hidden ${
          terbuka ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <BarAtas menu={menu} onBuka={() => setTerbuka(true)} />
        <main className="mx-auto w-full max-w-[88rem] flex-1 px-4 pb-12 sm:px-6 lg:px-8">
          <JudulHalaman judul={judul} pathname={pathname} />
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {!terbuka && <PeganganMenu onBuka={() => setTerbuka(true)} />}
    </div>
  )
}