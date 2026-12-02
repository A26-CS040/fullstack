import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, Globe, LogOut, Menu, Settings } from 'lucide-react'
import TombolTema from './TombolTema'
import { KotakMark } from './Logo'
import { useAuth } from '../context/AuthContext'
import { labelPeran } from '../data/akun'

const butirMenu =
  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-ink-50 focus-visible:bg-ink-50 focus-visible:outline-none'

const inisialDari = (nama) =>
  nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

function Avatar({ nama, className = 'size-8 text-xs' }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-gold-500 font-semibold text-ink-900 ${className}`}
    >
      {inisialDari(nama)}
    </span>
  )
}

function MenuProfil({ logout }) {
  const { user } = useAuth()
  const [buka, setBuka] = useState(false)
  const area = useRef(null)
  const pemicu = useRef(null)
  const owner = user.peran === 'owner'

  // Menutup saat klik di luar atau menekan Esc
  useEffect(() => {
    if (!buka) return
    const luar = (e) => {
      if (!area.current?.contains(e.target)) setBuka(false)
    }
    const esc = (e) => {
      if (e.key === 'Escape') {
        setBuka(false)
        pemicu.current?.focus()
      }
    }
    document.addEventListener('pointerdown', luar)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', luar)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  return (
    <div ref={area} className="relative">
      <button
        ref={pemicu}
        type="button"
        aria-haspopup="menu"
        aria-expanded={buka}
        onClick={() => setBuka((b) => !b)}
        className="flex items-center gap-2.5 rounded-full border border-ink-200 bg-white py-1 pl-1 pr-3 transition hover:border-gold-500"
      >
        <Avatar nama={user.nama} className="size-8 text-xs" />
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-32 truncate text-sm font-medium">{user.nama}</span>
          <span className="block text-xs text-ink-500">{labelPeran[user.peran]}</span>
        </span>
        <ChevronDown size={15} className={`text-ink-400 transition ${buka ? 'rotate-180' : ''}`} />
      </button>

      {buka && (
        <div
          role="menu"
          aria-label="Menu akun"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-ink-100 bg-white p-1.5 shadow-lg"
        >
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar nama={user.nama} className="size-10 text-sm" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold">{user.nama}</p>
              <p className="text-xs text-ink-500">{labelPeran[user.peran]}</p>
            </div>
          </div>

          <div className="my-1 border-t border-ink-100" />

          {owner && (
            <Link role="menuitem" to="/app/pengaturan" onClick={() => setBuka(false)} className={butirMenu}>
              <Settings size={16} className="text-ink-500" /> Pengaturan harga
            </Link>
          )}
          <Link role="menuitem" to="/" onClick={() => setBuka(false)} className={butirMenu}>
            <Globe size={16} className="text-ink-500" /> Beranda situs
          </Link>

          <div className="my-1 border-t border-ink-100" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setBuka(false)
              logout()
            }}
            className={butirMenu}
          >
            <LogOut size={16} className="text-ink-500" /> Keluar
          </button>
        </div>
      )}
    </div>
  )
}

export default function BarAtas({ menu, onBuka }) {
  const { keluar } = useAuth()
  const navigate = useNavigate()

  const logout = () => {
    navigate('/', { replace: true })
    keluar()
  }

  return (
    <header className="sticky top-0 z-30 border-b border-ink-100 bg-paper">
      <div className="mx-auto flex h-16 max-w-[88rem] items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* Kiri: hamburger dan lambang (layar kecil), jejak halaman */}
        <button
          type="button"
          onClick={onBuka}
          aria-label="Buka menu"
          className="grid size-10 place-items-center rounded-lg border border-ink-200 bg-white text-ink-700 transition hover:border-gold-500 lg:hidden"
        >
          <Menu size={18} />
        </button>
        <KotakMark className="lg:hidden" />
        <p className="hidden text-sm text-ink-500 sm:block">
          Cahaya Alam <span className="mx-1">/</span>
          <span className="font-medium text-ink-900">{menu}</span>
        </p>

        {/* Kanan: tema, profil dengan dropdown, ikon keluar */}
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <TombolTema className="border-ink-200 bg-white text-ink-700 hover:border-gold-500 hover:text-gold-600" />
          <MenuProfil logout={logout} />
          {/* Hapus tombol ini jika "Keluar" di dalam dropdown profil sudah cukup */}
          <button
            type="button"
            onClick={logout}
            title="Keluar"
            aria-label="Keluar"
            className="grid size-10 place-items-center rounded-full border border-ink-200 bg-white text-ink-700 transition hover:border-gold-500 hover:text-gold-600"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  )
}