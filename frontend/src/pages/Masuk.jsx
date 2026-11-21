import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'
import Field, { inputClass } from '../components/Field'
import { LayarMemuat } from '../components/Memuat'
import { useAuth } from '../context/AuthContext'

export default function Masuk() {
  const { user, memuat, masuk } = useAuth()
  const lokasi = useLocation()
  const dari = lokasi.state?.dari ?? '/app'

  const [f, setF] = useState({ username: '', password: '' })
  const [lihat, setLihat] = useState(false)
  const [error, setError] = useState({})
  const [proses, setProses] = useState(false)

  if (memuat) return <LayarMemuat pesan="Memeriksa sesi..." />
  // Sudah login -> langsung ke aplikasi (atau halaman yang tadi dituju)
  if (user) return <Navigate to={dari} replace />

  const ubah = (e) => {
    setF({ ...f, [e.target.name]: e.target.value })
    setError({})
  }

  const kirim = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!f.username.trim()) e.username = 'Nama pengguna wajib diisi.'
    if (!f.password) e.password = 'Kata sandi wajib diisi.'
    if (Object.keys(e).length > 0) return setError(e)

    setProses(true)
    try {
      await masuk(f.username, f.password)
    } catch (err) {
      setError({ umum: err.message })
      setProses(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Sisi kiri: merek */}
      <div className="hidden flex-col justify-between bg-ink-900 p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-gold-500 font-bold text-ink-900">
            CA
          </div>
          <span className="font-semibold">Cahaya Alam</span>
        </Link>
        <div>
          <p className="text-3xl font-semibold leading-snug tracking-tight">
            Pembukuan toko emas yang <span className="text-gold-300">rapi dan terpusat.</span>
          </p>
          <p className="mt-4 max-w-md text-ink-300">
            Catat penjualan, buyback, kas, dan stok perhiasan di satu tempat, lalu lihat laporan
            hariannya otomatis.
          </p>
        </div>
        <p className="text-xs text-ink-400">Prototipe MVP · Capstone Asah 2026 · Tim A26-CS040</p>
      </div>

      {/* Sisi kanan: form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-ink-500 hover:text-ink-900">
            <ArrowLeft size={16} /> Kembali ke beranda
          </Link>

          <h1 className="text-2xl font-semibold tracking-tight">Masuk</h1>
          <p className="mt-1 text-sm text-ink-500">Gunakan akun yang diberikan owner toko.</p>

          <form onSubmit={kirim} noValidate className="mt-8 space-y-5">
            {error.umum && (
              <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error.umum}</div>
            )}

            <Field label="Nama pengguna" error={error.username}>
              <input
                name="username" value={f.username} onChange={ubah}
                autoComplete="username" autoFocus
                className={inputClass(error.username)}
              />
            </Field>

            <Field label="Kata sandi" error={error.password}>
              <div className="relative">
                <input
                  name="password" type={lihat ? 'text' : 'password'}
                  value={f.password} onChange={ubah}
                  autoComplete="current-password"
                  className={`${inputClass(error.password)} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setLihat(!lihat)}
                  aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
                >
                  {lihat ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </Field>

            <button
              type="submit"
              disabled={proses}
              className="w-full rounded-xl bg-gold-500 py-3 text-sm font-semibold text-ink-900 transition hover:bg-gold-600 hover:text-white disabled:opacity-60"
            >
              {proses ? 'Memeriksa...' : 'Masuk'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}