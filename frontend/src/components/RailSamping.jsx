import { NavLink } from 'react-router-dom'
import { Plus, FileText, Gem, Search, Settings, Globe } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const gayaIkon = ({ isActive }) =>
  `group relative grid size-11 place-items-center rounded-full transition ${
    isActive ? 'bg-white/15 text-gold-300' : 'text-ink-300 hover:bg-white/10 hover:text-white'
  }`

function Petunjuk({ teks }) {
  return (
    <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition group-hover:opacity-100">
      {teks}
    </span>
  )
}

function Ikon({ to, label, ikon: Ikon_, end }) {
  return (
    <NavLink to={to} end={end} aria-label={label} className={gayaIkon}>
      <Ikon_ size={19} />
      <Petunjuk teks={label} />
    </NavLink>
  )
}

export default function RailSamping() {
  const { user } = useAuth()

  return (
    <aside className="fixed left-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-full bg-ink-900 p-2 shadow-xl lg:flex">
      {/* Aksi utama */}
      <NavLink
        to="/app/transaksi"
        aria-label="Catat transaksi"
        className="group relative grid size-11 place-items-center rounded-full bg-gold-500 text-ink-900 transition hover:bg-gold-300"
      >
        <Plus size={20} strokeWidth={2.5} />
        <Petunjuk teks="Catat transaksi" />
      </NavLink>

      <span className="my-1 h-px w-6 bg-white/10" />

      <Ikon to="/app/laporan" label="Laporan harian" ikon={FileText} />
      <Ikon to="/app/stok" label="Cek stok" ikon={Gem} />
      <Ikon to="/app/riwayat" label="Cari riwayat" ikon={Search} />

      <span className="my-1 h-px w-6 bg-white/10" />

      {user.peran === 'owner' && <Ikon to="/app/pengaturan" label="Pengaturan" ikon={Settings} />}
      <Ikon to="/" label="Beranda situs" ikon={Globe} end />
    </aside>
  )
}