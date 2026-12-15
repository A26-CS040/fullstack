import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  LayoutDashboard, ShoppingBag, Repeat, Wallet, Receipt, Gem, FileText, History,
  Settings, Globe, X, PanelLeftClose, PanelLeftOpen, MessageCircle,
} from 'lucide-react'
import { LogoMark } from './Logo'
import { useAuth } from '../context/AuthContext'
import { useTransaksi } from '../context/TransaksiContext'
import { useLayarBesar } from '../hooks/useLayarBesar'
import { LEBAR_MIN, LEBAR_MAX, LEBAR_CIUT } from '../hooks/useSidebar'
import { hariIniWIB } from '../utils/rekap'

const kelompok = [
  {
    judul: 'Ringkasan',
    item: [{ to: '/app', label: 'Dashboard', ikon: LayoutDashboard, end: true }],
  },
    {
    judul: 'Transaksi',
    item: [
      { to: '/app/penjualan', label: 'Penjualan', ikon: ShoppingBag, badge: 'penjualan' },
      { to: '/app/buyback', label: 'Buyback', ikon: Repeat, badge: 'buyback' },
      { to: '/app/kas-masuk', label: 'Kas masuk', ikon: Wallet, badge: 'kas_masuk' },
      { to: '/app/kas-keluar', label: 'Kas keluar', ikon: Receipt, badge: 'kas_keluar' },
    ],
  },
  {
    judul: 'Persediaan',
    item: [
      { to: '/app/stok', label: 'Stok perhiasan', ikon: Gem, badge: 'stok' },

    ],
  },
  {
    judul: 'Laporan',
    item: [
      { to: '/app/laporan', label: 'Laporan harian', ikon: FileText },
      { to: '/app/riwayat', label: 'Riwayat', ikon: History },
    ],
  },
  {
    judul: 'Asisten',
    owner: true,
    item: [{ to: '/app/chatbot', label: 'Chatbot AI', ikon: MessageCircle }],
  },
  {
    judul: 'Sistem',
    owner: true,
    item: [{ to: '/app/pengaturan', label: 'Pengaturan harga', ikon: Settings }],
  },
  {
    judul: 'Lainnya',
    item: [{ to: '/', label: 'Beranda situs', ikon: Globe, end: true }],
  },
]

const hariIni = (iso) =>
new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }) === hariIniWIB()

function Butir({ item, ringkas, jumlah, tutup }) {
  const { to, label, ikon: Ikon, end, badge } = item
  const n = badge ? jumlah[badge] : 0

  return (
    <NavLink
      to={to}
      end={end}
      onClick={tutup}
      title={ringkas ? label : undefined}
      aria-label={ringkas ? label : undefined}
      className={({ isActive }) =>
        `relative flex items-center rounded-lg py-2.5 text-sm font-medium transition ${
          ringkas ? 'justify-center' : 'gap-3 px-3'
        } ${isActive ? 'bg-gold-500/15 text-gold-300' : 'text-ink-300 hover:bg-white/5 hover:text-white'}`
      }
    >
      <Ikon size={18} className="shrink-0" />
      {!ringkas && <span className="truncate">{label}</span>}
      {n > 0 &&
        (ringkas ? (
          <span aria-hidden="true" className="absolute right-2 top-2 size-2 rounded-full bg-gold-500" />
        ) : (
          <span className="ml-auto rounded-full bg-gold-500/20 px-2 text-xs font-semibold leading-5 text-gold-300">
            {n}
          </span>
        ))}
    </NavLink>
  )
}

export default function Sidebar({ lebar, ciut, seret, gantiCiut, atur, reset, terbuka, tutup }) {
  const { user } = useAuth()
  const { daftar, stok } = useTransaksi()
  const besar = useLayarBesar()
  const ringkas = ciut && besar // mode ikon hanya berlaku di layar lebar
  const owner = user.peran === 'owner'

  const [menyeret, setMenyeret] = useState(false)
  const awalSentuh = useRef(null)

    // Jumlah transaksi hari ini per jenis, dan jumlah perhiasan tersedia
  const jumlah = { stok: stok.filter((s) => s.status === 'tersedia').length }
  for (const t of daftar) {
    if (hariIni(t.waktu)) jumlah[t.jenis] = (jumlah[t.jenis] ?? 0) + 1
  }

  // Pastikan gaya kursor kembali normal jika komponen hilang saat menarik pegangan
  useEffect(
    () => () => {
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    },
    [],
  )

  // Laci terbuka di layar kecil: kunci gulir halaman dan tutup dengan Esc
  useEffect(() => {
    if (!terbuka || besar) return
    const lama = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e) => {
      if (e.key === 'Escape') tutup()
    }
    window.addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = lama
      window.removeEventListener('keydown', esc)
    }
  }, [terbuka, besar, tutup])

  // ----- Menarik pegangan lebar (desktop) -----
  const mulai = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setMenyeret(true)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }
  const gerak = (e) => {
    if (menyeret) seret(e.clientX)
  }
  const selesai = (e) => {
    if (!menyeret) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    setMenyeret(false)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }
  const tombol = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      if (ciut) return
      if (lebar <= LEBAR_MIN) gantiCiut()
      else atur(lebar - 16)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      if (ciut) gantiCiut()
      else atur(lebar + 16)
    } else if (e.key === 'Home' || e.key === 'Enter') {
      e.preventDefault()
      reset()
    }
  }

  // ----- Geser ke kiri untuk menutup laci (layar sentuh) -----
  const mulaiSentuh = (e) => {
    awalSentuh.current = e.touches[0].clientX
  }
  const akhirSentuh = (e) => {
    if (awalSentuh.current === null) return
    const dx = e.changedTouches[0].clientX - awalSentuh.current
    awalSentuh.current = null
    if (dx < -60) tutup()
  }

  return (
    <aside
      aria-label="Menu utama"
      style={{ '--lebar': `${ringkas ? LEBAR_CIUT : lebar}px` }}
      onTouchStart={mulaiSentuh}
      onTouchEnd={akhirSentuh}
      className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-ink-900 text-white transition-[translate,visibility] duration-300 ease-out lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:w-[var(--lebar)] lg:max-w-none lg:shrink-0 lg:translate-x-0 ${
        menyeret ? 'lg:transition-none' : 'lg:transition-[width] lg:duration-200'
      } ${terbuka ? 'translate-x-0' : '-translate-x-full max-lg:invisible'}`}
    >
      {/* Kepala: lambang, nama toko, dan tombol kecilkan */}
      <div
        className={`flex shrink-0 ${
          ringkas ? 'flex-col items-center gap-2 py-3' : 'h-16 items-center justify-between gap-2 px-4'
        }`}
      >
        <Link
          to="/app"
          onClick={tutup}
          aria-label={ringkas ? 'Cahaya Alam, ke Dashboard' : undefined}
          title={ringkas ? 'Cahaya Alam' : undefined}
          className="flex min-w-0 items-center gap-3"
        >
          <LogoMark className="h-8 w-auto shrink-0" />
          {!ringkas && (
            <div className="min-w-0 leading-tight">
              <p className="truncate font-semibold">Cahaya Alam</p>
              <p className="truncate text-xs text-ink-400">Pembukuan Toko Emas</p>
            </div>
          )}
        </Link>

        {/* Kecilkan atau lebarkan sidebar (desktop) */}
        <button
          type="button"
          onClick={gantiCiut}
          title={ringkas ? 'Lebarkan menu' : 'Kecilkan menu'}
          aria-label={ringkas ? 'Lebarkan menu' : 'Kecilkan menu'}
          className="hidden size-8 shrink-0 place-items-center rounded-lg text-ink-300 transition hover:bg-white/10 hover:text-white lg:grid"
        >
          {ringkas ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>

        {/* Tutup laci (layar kecil) */}
        <button
          type="button"
          onClick={tutup}
          aria-label="Tutup menu"
          className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-300 transition hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* Menu: bisa digulir, scrollbar tipis */}
      <nav aria-label="Menu aplikasi" className="scroll-tipis min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-1">
        {kelompok
          .filter((k) => !k.owner || owner)
          .map((k, i) => (
            <div key={k.judul} className={i > 0 ? 'mt-4' : ''}>
              {ringkas ? (
                i > 0 && <hr className="mx-2 mb-3 border-white/10" />
              ) : (
                <p className="mb-1.5 px-3 text-[11px] uppercase tracking-widest text-ink-400">{k.judul}</p>
              )}
              <ul className="space-y-0.5">
                {k.item.map((item) => (
                  <li key={item.to}>
                    <Butir item={item} ringkas={ringkas} jumlah={jumlah} tutup={tutup} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </nav>

      {/* Pegangan geser lebar (desktop) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Ubah lebar menu"
        aria-valuenow={ringkas ? LEBAR_CIUT : lebar}
        aria-valuemin={LEBAR_CIUT}
        aria-valuemax={LEBAR_MAX}
        tabIndex={0}
        onPointerDown={mulai}
        onPointerMove={gerak}
        onPointerUp={selesai}
        onPointerCancel={selesai}
        onDoubleClick={reset}
        onKeyDown={tombol}
        className="group/pegangan absolute inset-y-0 -right-1 z-10 hidden w-2 cursor-col-resize touch-none outline-none lg:block"
      >
        <span
          className={`absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 transition ${
            menyeret
              ? 'bg-gold-500'
              : 'bg-transparent group-hover/pegangan:bg-gold-500/70 group-focus-visible/pegangan:bg-gold-500'
          }`}
        />
      </div>

      {/* Penanda geser di tepi laci (layar kecil) */}
      <span
        aria-hidden="true"
        className="absolute right-1.5 top-1/2 h-12 w-1 -translate-y-1/2 rounded-full bg-white/25 lg:hidden"
      />
    </aside>
  )
}