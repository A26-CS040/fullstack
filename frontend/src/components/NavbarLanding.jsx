import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Menu, X } from 'lucide-react'
import TombolTema from './TombolTema'
import { fitur, tentang } from '../data/landing'
import { KotakMark } from './Logo'

const menu = [
  {
    id: 'fitur',
    label: 'Fitur',
    lebar: 'w-[34rem]',
    kolom: true,
    semua: { href: '#fitur', judul: 'Lihat semua fitur →' },
    butir: fitur.map((f) => ({ href: `#fitur-${f.id}`, judul: f.judul, ringkas: f.ringkas })),
  },
  { id: 'tentang', label: 'Tentang', lebar: 'w-80', butir: tentang },
]

const gayaTautan =
  'rounded-lg px-3 py-2 text-sm font-medium text-ink-700 transition hover:bg-ink-50 hover:text-ink-900'

export default function NavbarLanding({ user }) {
  const [buka, setBuka] = useState(null) // dropdown desktop yang terbuka
  const [panel, setPanel] = useState(false) // panel menu layar kecil
  const [lipat, setLipat] = useState(null) // kelompok yang terbuka di layar kecil
  const area = useRef(null)
  const jeda = useRef(null)
  const tipe = useRef('')

  useEffect(() => () => clearTimeout(jeda.current), [])

  // Dropdown tertutup saat klik di luar atau menekan Esc
  useEffect(() => {
    if (!buka) return
    const luar = (e) => {
      if (!area.current?.contains(e.target)) setBuka(null)
    }
    const esc = (e) => {
      if (e.key === 'Escape') setBuka(null)
    }
    document.addEventListener('pointerdown', luar)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', luar)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  // Hover hanya untuk mouse. Layar sentuh memakai ketukan.
  const masukHover = (id) => (e) => {
    if (e.pointerType !== 'mouse') return
    clearTimeout(jeda.current)
    setBuka(id)
  }
  const keluarHover = (e) => {
    if (e.pointerType !== 'mouse') return
    clearTimeout(jeda.current)
    jeda.current = setTimeout(() => setBuka(null), 150)
  }

  // Mouse: klik memastikan terbuka (hover sudah membukanya). Sentuh dan keyboard: bergantian.
  const klikTombol = (id) => () => {
    const t = tipe.current
    tipe.current = ''
    setBuka((b) => (t === 'mouse' ? id : b === id ? null : id))
  }

  const tutupPanel = () => setPanel(false)
  const tujuan = user ? '/app' : '/masuk'

  return (
    <header ref={area} className="sticky top-0 z-50 border-b border-ink-100 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
                <Link to="/" className="flex shrink-0 items-center gap-3">
          <KotakMark />
          <span className="hidden font-semibold sm:block">Cahaya Alam</span>
        </Link>

        {/* Menu desktop */}
        <nav aria-label="Navigasi utama" className="ml-4 hidden items-center gap-1 lg:flex">
          {[menu[0], 'tampilan', menu[1]].map((m) =>
            m === 'tampilan' ? (
              <a key="tampilan" href="#tampilan" className={gayaTautan}>
                Tampilan
              </a>
            ) : (
              <div
                key={m.id}
                className="relative"
                onPointerEnter={masukHover(m.id)}
                onPointerLeave={keluarHover}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setBuka((b) => (b === m.id ? null : b))
                }}
              >
                <button
                  type="button"
                  aria-expanded={buka === m.id}
                  aria-controls={`menu-${m.id}`}
                  onPointerDown={(e) => {
                    tipe.current = e.pointerType
                  }}
                  onClick={klikTombol(m.id)}
                  className={`flex items-center gap-1.5 ${gayaTautan} ${buka === m.id ? 'bg-ink-50 text-ink-900' : ''}`}
                >
                  {m.label}
                  <ChevronDown size={15} className={`transition ${buka === m.id ? 'rotate-180' : ''}`} />
                </button>

                {buka === m.id && (
                  <div
                    id={`menu-${m.id}`}
                    className={`absolute left-0 top-full z-50 pt-2 ${m.lebar} max-w-[calc(100vw-2rem)]`}
                  >
                    <div className="rounded-xl border border-ink-100 bg-white p-2 shadow-lg">
                      <ul className={m.kolom ? 'grid grid-cols-2 gap-x-1' : ''}>
                        {m.butir.map((b) => (
                          <li key={b.href}>
                            <a
                              href={b.href}
                              onClick={() => setBuka(null)}
                              className="block rounded-lg px-3 py-2.5 transition hover:bg-ink-50 focus-visible:bg-ink-50"
                            >
                              <span className="block text-sm font-semibold">{b.judul}</span>
                              <span className="mt-0.5 block text-xs text-ink-500">{b.ringkas}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                      {m.semua && (
                        <a
                          href={m.semua.href}
                          onClick={() => setBuka(null)}
                          className="mt-1 block rounded-lg border-t border-ink-100 px-3 py-2.5 text-sm font-medium transition hover:bg-ink-50"
                        >
                          {m.semua.judul}
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ),
          )}
        </nav>

        {/* Kanan */}
        <div className="ml-auto flex items-center gap-3">
          <TombolTema className="border-ink-200 bg-white text-ink-700 hover:border-gold-500 hover:text-gold-600" />
          <Link
            to={tujuan}
            className="rounded-lg bg-ink-900 px-4 py-2 text-sm font-semibold text-gold-300 transition hover:bg-ink-700"
          >
            {user ? 'Buka aplikasi' : 'Masuk'}
          </Link>
          <button
            type="button"
            aria-label={panel ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={panel}
            onClick={() => setPanel((p) => !p)}
            className="grid size-10 place-items-center rounded-lg border border-ink-200 text-ink-700 transition hover:border-gold-500 lg:hidden"
          >
            {panel ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Menu layar kecil */}
      {panel && (
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-ink-100 bg-white lg:hidden">
          <div className="mx-auto max-w-6xl space-y-1 px-4 py-3">
            {[menu[0], 'tampilan', menu[1]].map((m) =>
              m === 'tampilan' ? (
                <a key="tampilan" href="#tampilan" onClick={tutupPanel} className={`block ${gayaTautan}`}>
                  Tampilan
                </a>
              ) : (
                <div key={m.id}>
                  <button
                    type="button"
                    aria-expanded={lipat === m.id}
                    onClick={() => setLipat((l) => (l === m.id ? null : m.id))}
                    className={`flex w-full items-center justify-between ${gayaTautan}`}
                  >
                    {m.label}
                    <ChevronDown size={15} className={`transition ${lipat === m.id ? 'rotate-180' : ''}`} />
                  </button>
                  {lipat === m.id && (
                    <ul className="mb-2 ml-3 border-l border-ink-100 pl-2">
                      {m.butir.map((b) => (
                        <li key={b.href}>
                          <a
                            href={b.href}
                            onClick={tutupPanel}
                            className="block rounded-lg px-3 py-2 transition hover:bg-ink-50"
                          >
                            <span className="block text-sm font-medium">{b.judul}</span>
                            <span className="block text-xs text-ink-500">{b.ringkas}</span>
                          </a>
                        </li>
                      ))}
                      {m.semua && (
                        <li>
                          <a
                            href={m.semua.href}
                            onClick={tutupPanel}
                            className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-ink-50"
                          >
                            {m.semua.judul}
                          </a>
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              ),
            )}
          </div>
        </div>
      )}
    </header>
  )
}