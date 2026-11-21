import { useState } from 'react'
import FormPenjualan from '../components/FormPenjualan'
import FormBuyback from '../components/FormBuyback'
import FormKas from '../components/FormKas'
import DaftarTransaksi from '../components/DaftarTransaksi'
import { jenisTransaksi } from '../utils/jenis'

export default function Transaksi() {
  const [jenis, setJenis] = useState('penjualan')

  return (
    <div className="grid gap-6 xl:grid-cols-5">
      <div className="rounded-2xl border border-ink-100 bg-white p-6 xl:col-span-3">
        <h2 className="text-base font-semibold">Catat transaksi</h2>

        <div className="mt-4 flex w-fit flex-wrap rounded-xl bg-ink-50 p-1">
          {Object.entries(jenisTransaksi).map(([id, { label, ikon: Ikon }]) => (
            <button
              key={id}
              onClick={() => setJenis(id)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                jenis === id ? 'bg-ink-900 text-gold-300' : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              <Ikon size={16} />
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {jenis === 'penjualan' && <FormPenjualan />}
          {jenis === 'buyback' && <FormBuyback />}
          {(jenis === 'kas_masuk' || jenis === 'kas_keluar') && (
            <FormKas key={jenis} jenis={jenis} />
          )}
        </div>
      </div>

      <div className="xl:col-span-2">
        <DaftarTransaksi />
      </div>
    </div>
  )
}