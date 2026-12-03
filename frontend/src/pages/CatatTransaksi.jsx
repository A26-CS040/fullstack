import FormBuyback from '../components/FormBuyback'
import FormKas from '../components/FormKas'
import DaftarJenis from '../components/DaftarJenis'
import KasirPenjualan from '../components/KasirPenjualan'

// Judul halaman sudah tampil di atas (MainLayout), jadi kartu form langsung berisi isian.
export default function CatatTransaksi({ jenis }) {
  return (
    jenis === 'penjualan' ? <KasirPenjualan /> : (
    <div className="grid gap-6 xl:grid-cols-5">
      <div className="rounded-2xl border border-ink-100 bg-white p-6 xl:col-span-3">
        {jenis === 'buyback' && <FormBuyback />}
        {(jenis === 'kas_masuk' || jenis === 'kas_keluar') && <FormKas key={jenis} jenis={jenis} />}
      </div>

      <div className="xl:col-span-2">
        <DaftarJenis jenis={jenis} />
      </div>
    </div>
    )
  )
}