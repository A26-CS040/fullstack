import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ArrowLeftRight, Gem, FileText, History, Settings, LogOut,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { labelPeran } from '../data/akun'

const menu = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/transaksi', label: 'Transaksi', icon: ArrowLeftRight },
  { to: '/app/stok', label: 'Stok Perhiasan', icon: Gem },
  { to: '/app/laporan', label: 'Laporan Harian', icon: FileText },
  { to: '/app/riwayat', label: 'Riwayat', icon: History },
]

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? 'bg-gold-500/15 text-gold-300'
      : 'text-ink-300 hover:bg-white/5 hover:text-white'
  }`

export default function Sidebar() {
  const { user, keluar } = useAuth()
  const navigate = useNavigate()

  const inisial = user.nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const logout = () => {
    navigate('/', { replace: true })
    keluar()
  }

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-ink-900 p-5 text-white">
      {/* Logo */}
      <div className="mb-8 flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-gold-500 font-bold text-ink-900">
          CA
        </div>
        <div>
          <p className="font-semibold leading-tight">Cahaya Alam</p>
          <p className="text-xs text-ink-400">Pembukuan Toko Emas</p>
        </div>
      </div>

      {/* Menu utama */}
      <p className="mb-2 text-[11px] uppercase tracking-widest text-ink-400">Menu</p>
      <nav className="flex flex-col gap-1">
        {menu.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass}>
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Bagian bawah */}
      <div className="mt-auto space-y-3">
        {user.peran === 'owner' && (
          <NavLink to="/app/pengaturan" className={linkClass}>
            <Settings size={18} />
            Pengaturan
          </NavLink>
        )}

        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-gold-500 text-sm font-semibold text-ink-900">
            {inisial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.nama}</p>
            <p className="text-xs text-ink-400">{labelPeran[user.peran]}</p>
          </div>
          <button
            onClick={logout}
            title="Keluar"
            aria-label="Keluar"
            className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-300 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}