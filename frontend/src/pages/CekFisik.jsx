import { Fragment, useEffect, useState, useRef } from 'react'
import { CheckCircle2, AlertTriangle, RefreshCw, Search } from 'lucide-react'
import { api } from '../api'
import Field, { inputClass } from '../components/Field'
import { useTransaksi } from '../context/TransaksiContext'
import { useApiData } from '../hooks/useApiData'
import { galatForm } from '../utils/galat'
import { rupiah, gram } from '../utils/format'
import InputRupiah from '../components/InputRupiah'
import KonfirmasiSimpan from '../components/KonfirmasiSimpan'

const jumlahGram = (arr) => arr.reduce((a, s) => a + Math.round(s.berat * 100), 0) / 100

const labelSelisih = (n) => {
  if (n === 0) return 'Cocok'
  return n > 0 ? `Lebih ${rupiah(n)}` : `Kurang ${rupiah(-n)}`
}

const tglJam = (iso) => {
  const d = new Date(iso)
  return {
    tgl: d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' }),
    jam: d.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }),
  }
}

function HasilCek({ r, onTutup }) {
  if (r.cocok) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-5 text-emerald-700">
        <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="font-semibold">Cek fisik tersimpan: kas dan stok cocok.</p>
          <p className="mt-1 text-sm">Semua perhiasan ditemukan dan uang di laci sama dengan buku.</p>
        </div>
        <button onClick={onTutup} className="text-sm underline">Tutup</button>
      </div>
    )
  }
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-700">
      <div className="flex items-start gap-3">
        <AlertTriangle size={20} className="mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="font-semibold">Cek fisik tersimpan: ada selisih.</p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
            <li>
              Kas: {labelSelisih(r.selisihKas)} (buku {rupiah(r.kasSistem)}, di laci {rupiah(r.kasFisik)})
            </li>
            <li>
              {r.hilangItem === 0
                ? 'Stok: semua perhiasan ditemukan'
                : `Stok: ${r.hilangItem} perhiasan tidak ditemukan (${gram(r.hilangGram)})`}
            </li>
          </ul>
          {r.hilang.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-sm">
              {r.hilang.map((h) => (
                <li key={h.id}>
                  {h.kode} · {h.nama} · {gram(h.berat)} · {h.kadar}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs">Hasil ini hanya dicatat. Stok dan saldo di sistem tidak diubah otomatis.</p>
        </div>
        <button onClick={onTutup} className="text-sm underline">Tutup</button>
      </div>
    </div>
  )
}

function FormCek() {
  const { muatUlang } = useTransaksi()
  const [percobaan, setPercobaan] = useState(0)
  const [snap, setSnap] = useState(null)
  const [galatMuat, setGalatMuat] = useState('')
  const [ada, setAda] = useState(() => new Set())
  const [kas, setKas] = useState('')
  const [catatan, setCatatan] = useState('')
  const [q, setQ] = useState('')
  const [error, setError] = useState({})
  const [basi, setBasi] = useState(false)
  const [proses, setProses] = useState(false)
  const konfirmasiRef = useRef(null)
  const [hasil, setHasil] = useState(null)

  // Mengambil potret data. Setiap dimuat, centangan dan isian dikosongkan.
  useEffect(() => {
    let batal = false
    api
      .get('/cek-fisik/siap')
      .then((d) => {
        if (batal) return
        setSnap(d)
        setAda(new Set())
        setKas('')
        setError({})
        setBasi(false)
        setGalatMuat('')
      })
      .catch((e) => {
        if (!batal) setGalatMuat(e.message)
      })
    return () => {
      batal = true
    }
  }, [percobaan])

  if (!snap) {
    return (
      <div
        className={`rounded-2xl border p-8 text-sm ${
          galatMuat ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-ink-100 bg-white text-ink-400'
        }`}
      >
        {galatMuat || 'Memuat data stok...'}
        {galatMuat && (
          <button onClick={() => setPercobaan((n) => n + 1)} className="ml-3 underline">
            Coba lagi
          </button>
        )}
      </div>
    )
  }

  const stok = snap.stok
  const kata = q.trim().toLowerCase()
  const tampil = stok.filter(
    (s) => !kata || s.nama.toLowerCase().includes(kata) || s.kode.toLowerCase().includes(kata),
  )
  const ditandai = stok.filter((s) => ada.has(s.id))
  const belum = stok.filter((s) => !ada.has(s.id))

  const kasAngka = kas.trim() === '' ? null : Number(kas)
  const kasValid = kasAngka !== null && Number.isFinite(kasAngka) && kasAngka >= 0
  const selisihKas = kasValid ? Math.round(kasAngka) - snap.saldoSistem : null

  const ubahAda = (id) =>
    setAda((prev) => {
      const baru = new Set(prev)
      if (baru.has(id)) baru.delete(id)
      else baru.add(id)
      return baru
    })

  const simpan = async (ev) => {
    ev.preventDefault()
    setHasil(null)
    const e = {}
    if (!kasValid) e.kasFisik = 'Isi jumlah uang di laci (boleh 0).'
    setError(e)
    setBasi(false)
    if (Object.keys(e).length > 0) return

    if (
      belum.length > 0 &&
      !window.confirm(
        `${belum.length} perhiasan belum ditandai ada dan akan dicatat sebagai TIDAK DITEMUKAN. Lanjutkan?`,
      )
    ) {
      return
    }

    setProses(true)
    try {
      const r = await api.post('/cek-fisik', {
        kasFisik: Math.round(kasAngka),
        saldoDilihat: snap.saldoSistem,
        diperiksa: stok.map((s) => s.id),
        ada: ditandai.map((s) => s.id),
        catatan: catatan.trim(),
      })
      setHasil(r)
      setCatatan('')
      await muatUlang() // log, rekap, dan riwayat ikut diperbarui
      setPercobaan((n) => n + 1)
    } catch (err) {
      setError(galatForm(err, ['kasFisik', 'catatan']))
      setBasi(err.status === 409)
    } finally {
      setProses(false)
    }
  }

  return (
    <div className="space-y-6">
      {hasil && <HasilCek r={hasil} onTutup={() => setHasil(null)} />}

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Daftar perhiasan */}
        <div className="rounded-2xl border border-ink-100 bg-white p-6 xl:col-span-3">
          <h2 className="text-base font-semibold">Hitung perhiasan di etalase</h2>
          <p className="mt-1 text-sm text-ink-500">
            Centang setiap perhiasan yang <b>benar-benar ada</b> di toko. Yang tidak dicentang dicatat
            sebagai tidak ditemukan.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari nama atau kode..."
                className="w-56 rounded-xl border border-ink-200 bg-ink-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => setAda(new Set(stok.map((s) => s.id)))}
              className="rounded-xl border border-ink-200 px-3.5 py-2 text-sm font-medium transition hover:border-gold-500"
            >
              Tandai semua ada
            </button>
            <button
              type="button"
              onClick={() => setAda(new Set())}
              className="rounded-xl border border-ink-200 px-3.5 py-2 text-sm font-medium transition hover:border-gold-500"
            >
              Kosongkan
            </button>
            <button
              type="button"
              onClick={() => setPercobaan((n) => n + 1)}
              className="ml-auto flex items-center gap-1.5 text-sm text-ink-500 underline hover:text-ink-900"
            >
              <RefreshCw size={14} /> Muat ulang data
            </button>
          </div>

          {stok.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400">
              Tidak ada perhiasan tersedia di sistem.
            </div>
          ) : (
            <div className="mt-4 max-h-[28rem] overflow-auto rounded-xl border border-ink-100">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
                    <th className="w-12 px-4 py-3 font-medium">Ada</th>
                    <th className="py-3 font-medium">Kode</th>
                    <th className="py-3 font-medium">Perhiasan</th>
                    <th className="py-3 text-right font-medium">Berat</th>
                    <th className="px-4 py-3 font-medium">Kadar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {tampil.map((s) => (
                    <tr key={s.id} className={ada.has(s.id) ? 'bg-emerald-50' : ''}>
                      <td className="px-4 py-3">
                        <input
                          id={s.id}
                          type="checkbox"
                          checked={ada.has(s.id)}
                          onChange={() => ubahAda(s.id)}
                          className="size-4 cursor-pointer accent-gold-500"
                        />
                      </td>
                      <td className="py-3 font-mono text-xs text-ink-500">
                        <label htmlFor={s.id} className="block cursor-pointer">{s.kode}</label>
                      </td>
                      <td className="py-3">
                        <label htmlFor={s.id} className="block cursor-pointer">
                          <span className="font-medium">{s.nama}</span>
                          <span className="ml-2 text-xs text-ink-400">
                            {s.kategori === 'baru' ? 'Baru' : 'Lama'}
                          </span>
                        </label>
                      </td>
                      <td className="py-3 text-right font-medium">{gram(s.berat)}</td>
                      <td className="px-4 py-3">{s.kadar}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {tampil.length === 0 && (
                <p className="py-8 text-center text-sm text-ink-400">Tidak ada perhiasan yang cocok.</p>
              )}
            </div>
          )}

          <p className="mt-3 text-sm text-ink-500">
            {ditandai.length} dari {stok.length} perhiasan ditandai ada.
          </p>
        </div>

        {/* Kas dan ringkasan */}
        <form
          onSubmit={simpan}
          noValidate
          className="h-fit space-y-5 rounded-2xl border border-ink-100 bg-white p-6 xl:col-span-2"
        >
          <h2 className="text-base font-semibold">Uang tunai dan ringkasan</h2>

          {error.umum && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error.umum}
              {basi && (
                <button
                  type="button"
                  onClick={() => setPercobaan((n) => n + 1)}
                  className="mt-2 block font-medium underline"
                >
                  Muat ulang data sekarang
                </button>
              )}
            </div>
          )}

          <div className="rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-500">
            Saldo kas menurut buku:{' '}
            <span className="font-semibold text-ink-900">{rupiah(snap.saldoSistem)}</span>
          </div>

          <Field
            label="Uang tunai di laci (Rp)"
            error={error.kasFisik}
            hint="Hitung uang yang ada sekarang, lalu isi totalnya."
          >
            <InputRupiah value={kas} onChange={(e) => setKas(e.target.value)} error={error.kasFisik} />
          </Field>

          {selisihKas !== null && (
            <p
              className={`rounded-xl px-4 py-3 text-sm font-medium ${
                selisihKas === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}
            >
              Kas: {labelSelisih(selisihKas)}
            </p>
          )}

          <div className="space-y-2 rounded-xl bg-ink-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-500">Ditandai ada</span>
              <span className="font-medium">
                {ditandai.length} item · {gram(jumlahGram(ditandai))}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Belum ditandai</span>
              <span className={`font-medium ${belum.length > 0 ? 'text-rose-700' : ''}`}>
                {belum.length} item · {gram(jumlahGram(belum))}
              </span>
            </div>
          </div>

          <Field label="Catatan (opsional)" error={error.catatan}>
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: cek sore, ditemani Pak Ilham"
              className={inputClass(error.catatan)}
            />
          </Field>

          <button
            type="submit"
            disabled={proses}
            className="w-full rounded-xl bg-gold-500 py-3 text-sm font-semibold text-ink-900 transition hover:bg-gold-600 hover:text-white disabled:opacity-60"
          >
            {proses ? 'Menyimpan...' : 'Simpan hasil cek fisik'}
          </button>
          <KonfirmasiSimpan formRef={konfirmasiRef} />
    </form>
      </div>
    </div>
  )
}

function RiwayatCek() {
  const { data, galat } = useApiData('/cek-fisik')
  const [buka, setBuka] = useState(null)

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-6">
      <h2 className="text-base font-semibold">Riwayat cek fisik</h2>

      {galat && <p className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{galat}</p>}

      {!data ? (
        !galat && <p className="mt-4 text-sm text-ink-400">Memuat riwayat...</p>
      ) : data.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">
          Belum ada cek fisik. Disarankan dilakukan setiap hari.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
                <th className="pb-3 font-medium">Waktu</th>
                <th className="pb-3 font-medium">Dicek oleh</th>
                <th className="pb-3 font-medium">Kas</th>
                <th className="pb-3 font-medium">Stok</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {data.map((c) => {
                const w = tglJam(c.waktu)
                const terbuka = buka === c.id
                return (
                  <Fragment key={c.id}>
                    <tr
                      onClick={() => setBuka(terbuka ? null : c.id)}
                      className="cursor-pointer transition hover:bg-ink-50"
                    >
                      <td className="py-3">
                        <p className="font-medium">{w.tgl}</p>
                        <p className="text-xs text-ink-400">{w.jam} WIB</p>
                      </td>
                      <td className="py-3">{c.oleh}</td>
                      <td className={`py-3 ${c.selisihKas === 0 ? '' : 'font-medium text-rose-700'}`}>
                        {labelSelisih(c.selisihKas)}
                      </td>
                      <td className={`py-3 ${c.hilangItem === 0 ? '' : 'font-medium text-rose-700'}`}>
                        {c.hilangItem === 0
                          ? 'Lengkap'
                          : `${c.hilangItem} item hilang (${gram(c.hilangGram)})`}
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${
                            c.cocok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {c.cocok ? 'Cocok' : 'Ada selisih'}
                        </span>
                      </td>
                    </tr>
                    {terbuka && (
                      <tr className="bg-ink-50">
                        <td colSpan={5} className="space-y-3 px-4 py-4 text-sm">
                          <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
                            <p className="flex justify-between gap-4">
                              <span className="text-ink-500">Kas menurut buku</span>
                              <span className="font-medium">{rupiah(c.kasSistem)}</span>
                            </p>
                            <p className="flex justify-between gap-4">
                              <span className="text-ink-500">Uang di laci</span>
                              <span className="font-medium">{rupiah(c.kasFisik)}</span>
                            </p>
                            <p className="flex justify-between gap-4">
                              <span className="text-ink-500">Stok menurut buku</span>
                              <span className="font-medium">
                                {c.stokSistem.item} item · {gram(c.stokSistem.gram)}
                              </span>
                            </p>
                            <p className="flex justify-between gap-4">
                              <span className="text-ink-500">Stok ditemukan</span>
                              <span className="font-medium">
                                {c.stokFisik.item} item · {gram(c.stokFisik.gram)}
                              </span>
                            </p>
                          </div>
                          {c.hilang.length > 0 && (
                            <div>
                              <p className="font-medium text-rose-700">Perhiasan tidak ditemukan:</p>
                              <ul className="mt-1 space-y-0.5">
                                {c.hilang.map((h) => (
                                  <li key={h.id}>
                                    {h.kode} · {h.nama} · {gram(h.berat)} · {h.kadar}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {c.catatan && <p className="text-ink-500">Catatan: {c.catatan}</p>}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function CekFisik() {
  return (
    <div className="space-y-6">
      <FormCek />
      <RiwayatCek />
    </div>
  )
}