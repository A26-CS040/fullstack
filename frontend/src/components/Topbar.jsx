import { Search, Bell } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Topbar() {
  const { user } = useAuth()
  const tanggal = new Date().toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <header className="flex items-center justify-between gap-4 border-b border-ink-100 bg-white px-6 py-4 lg:px-8">
      <div>
        <h1 className="text-lg font-semibold">Selamat datang, {user.nama}</h1>
        <p className="text-sm text-ink-500">{tanggal}</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="text"
            placeholder="Cari transaksi atau perhiasan..."
            className="w-72 rounded-xl border border-ink-200 bg-ink-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white"
          />
        </div>
        <button className="grid size-10 place-items-center rounded-xl border border-ink-200 text-ink-700 transition hover:border-gold-500 hover:text-gold-600">
          <Bell size={18} />
        </button>
      </div>
    </header>
  )
}