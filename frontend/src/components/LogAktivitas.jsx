import { useTransaksi } from '../context/TransaksiContext'

const warna = {
  Penjualan: 'bg-emerald-50 text-emerald-700',
  'Kas masuk': 'bg-emerald-50 text-emerald-700',
  Buyback: 'bg-gold-50 text-gold-700',
  'Kas keluar': 'bg-rose-50 text-rose-700',
}

export default function LogAktivitas() {
  const { log } = useTransaksi()

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-6">
      <h2 className="text-base font-semibold">Log aktivitas</h2>
      <p className="text-sm text-ink-500">
        Catatan otomatis siapa mengerjakan apa dan kapan. Disimpan di browser ini, maksimal 500
        aktivitas terakhir.
      </p>

      {log.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400">
          Belum ada aktivitas tercatat.
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
                <th className="pb-3 font-medium">Waktu</th>
                <th className="pb-3 font-medium">Pengguna</th>
                <th className="pb-3 font-medium">Aktivitas</th>
                <th className="pb-3 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {log.map((l) => {
                const d = new Date(l.waktu)
                return (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap py-3 pr-4">
                      <p className="font-medium">
                        {d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                      <p className="text-xs text-ink-400">
                        {d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </p>
                    </td>
                    <td className="py-3 pr-4">{l.pengguna}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                          warna[l.aksi] ?? 'bg-ink-100 text-ink-700'
                        }`}
                      >
                        {l.aksi}
                      </span>
                    </td>
                    <td className="py-3 text-ink-500">{l.detail}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}