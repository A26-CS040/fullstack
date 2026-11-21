import { AlertTriangle } from 'lucide-react'

export function LayarMemuat({ pesan = 'Memuat...' }) {
  return (
    <div className="grid min-h-screen place-items-center bg-paper">
      <div className="flex flex-col items-center gap-4">
        <div className="size-10 animate-spin rounded-full border-4 border-gold-100 border-t-gold-500" />
        <p className="text-sm text-ink-500">{pesan}</p>
      </div>
    </div>
  )
}

export function LayarGalat({ pesan, onCoba, onKeluar }) {
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-6">
      <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-rose-50 text-rose-600">
          <AlertTriangle size={22} />
        </div>
        <h1 className="mt-4 text-lg font-semibold">Data belum bisa dimuat</h1>
        <p className="mt-2 text-sm text-ink-500">{pesan}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={onCoba}
            className="rounded-xl bg-gold-500 px-5 py-2.5 text-sm font-semibold text-ink-900 transition hover:bg-gold-600 hover:text-white"
          >
            Coba lagi
          </button>
          <button
            onClick={onKeluar}
            className="rounded-xl border border-ink-200 px-5 py-2.5 text-sm font-medium text-ink-700 transition hover:border-gold-500"
          >
            Keluar
          </button>
        </div>
      </div>
    </div>
  )
}