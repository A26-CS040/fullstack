import { useLayoutEffect, useRef } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTransaksi } from '../context/TransaksiContext'
import { labelPeran } from '../data/akun'
import TombolTema from './TombolTema'

const menu = [
  { to: '/app', label: 'Dashboard', end: true },
  { to: '/app/transaksi', label: 'Transaksi', badge: 'transaksi' },
  { to: '/app/stok', label: 'Stok', badge: 'stok' },
  { to: '/app/laporan', label: 'Laporan' },
  { to: '/app/cek-fisik', label: 'Cek Fisik' },
  { to: '/app/riwayat', label: 'Riwayat' },
  { to: '/app/pengaturan', label: 'Pengaturan', owner: true },
]

const hariIni = (iso) => new Date(iso).toDateString() === new Date().toDateString()

export default function NavAtas() {
  const { user, keluar } = useAuth()
  const { daftar, stok } = useTransaksi()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const owner = user.peran === 'owner'

  const wadah = useRef(null)
  const pil = useRef(null)
  const sudah = useRef(false)

  // Angka pada lencana (data asli dari server)
  const nTransaksi = daftar.filter((t) => hariIni(t.waktu)).length
  const nStok = stok.filter((s) => s.status === 'tersedia').length
  const jumlah = { transaksi: nTransaksi, stok: nStok }

  // Menggeser pil hitam ke menu yang sedang aktif
  useLayoutEffect(() => {
    const letak = () => {
      const w = wadah.current
      const p = pil.current
      if (!w || !p) return
      const aktif = w.querySelector('[aria-current="page"]')
      if (!aktif) {
        p.style.opacity = '0'
        return
      }
      // Pertama kali tampil: langsung di tempat, tanpa meluncur dari kiri
      if (!sudah.current) p.style.transition = 'none'
      p.style.opacity = '1'
      p.style.width = `${aktif.offsetWidth}px`
      p.style.height = `${aktif.offsetHeight}px`
      p.style.transform = `translate(${aktif.offsetLeft}px, ${aktif.offsetTop}px)`
      if (!sudah.current) {
        p.getBoundingClientRect() // paksa browser menerapkan posisi awal
        p.style.transition = ''
        sudah.current = true
      }
    }

    letak()
    window.addEventListener('resize', letak)
    document.fonts?.ready.then(letak)
    return () => window.removeEventListener('resize', letak)
  }, [pathname, owner, nTransaksi, nStok])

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
    <header className="sticky top-0 z-30 border-b border-ink-100/70 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex max-w-[88rem] items-center gap-3 px-4 py-3 sm:px-6 lg:gap-5 lg:px-8">
        {/* Logo */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-ink-900 font-bold text-gold-300">
            CA
          </div>
          <div className="hidden leading-tight xl:block">
            <p className="font-semibold">Cahaya Alam</p>
            <p className="text-xs text-ink-400">Pembukuan Toko Emas</p>
          </div>
        </div>

        {/* Menu modul */}
        <div className="tanpa-scrollbar min-w-0 flex-1 overflow-x-auto lg:flex lg:justify-center">
          <nav
            ref={wadah}
            className="relative inline-flex items-center gap-1 rounded-full border border-ink-100 bg-white p-1.5"
          >
            <span
              ref={pil}
              aria-hidden="true"
              className="absolute left-0 top-0 z-0 rounded-full bg-ink-900 opacity-0 transition-[transform,width,height,opacity] duration-300 ease-out"
            />

            {menu
              .filter((m) => !m.owner || owner)
              .map(({ to, label, end, badge }) => {
                const n = badge ? jumlah[badge] : 0
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `relative z-10 flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                        isActive ? 'text-gold-300' : 'text-ink-500 hover:text-ink-900'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {label}
                        {n > 0 && (
                          <span
                            className={`grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold leading-5 ${
                              isActive ? 'bg-gold-500 text-ink-900' : 'bg-gold-100 text-gold-700'
                            }`}
                          >
                            {n}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                )
              })}
          </nav>
        </div>

        {/* Pengguna */}
        <div className="flex shrink-0 items-center gap-3">
            <TombolTema className="border-ink-200 bg-white text-ink-700 hover:border-gold-500 hover:text-gold-600" />
            <div className="hidden text-right leading-tight md:block">
            <p className="text-sm font-medium">{user.nama}</p>
            <p className="text-xs text-ink-400">{labelPeran[user.peran]}</p>
          </div>
          <div className="grid size-10 place-items-center rounded-full bg-gold-500 text-sm font-semibold text-ink-900">
            {inisial}
          </div>
          <button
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