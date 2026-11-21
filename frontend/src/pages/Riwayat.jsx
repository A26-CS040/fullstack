import { useState } from 'react'
import RiwayatTransaksi from '../components/RiwayatTransaksi'
import LogAktivitas from '../components/LogAktivitas'

export default function Riwayat() {
  const [tab, setTab] = useState('transaksi')

  return (
    <div className="space-y-6">
      <div className="flex w-fit rounded-xl bg-ink-50 p-1">
        {[['transaksi', 'Riwayat transaksi'], ['log', 'Log aktivitas']].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === id ? 'bg-ink-900 text-gold-300' : 'text-ink-500 hover:text-ink-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'transaksi' ? <RiwayatTransaksi /> : <LogAktivitas />}
    </div>
  )
}