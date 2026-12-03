import Field from './Field'
import InputRupiah from './InputRupiah'
import { rupiah } from '../utils/format'

export default function Pembayaran({ total, arah = 'masuk', diterima = '', setDiterima, errorDiterima }) {
  return (
    <div className="space-y-4 rounded-xl border border-ink-100 bg-ink-50 p-4">
      <p className="text-sm font-medium text-ink-700">Pembayaran tunai</p>
      {arah === 'masuk' && (
        <Field label="Uang diterima dari pelanggan" wajib error={errorDiterima} hint={`Kembalian: ${rupiah(Math.max(0, (Number(diterima) || 0) - total))}`}>
          <InputRupiah name="uangDiterima" value={diterima} onChange={(e) => setDiterima(e.target.value)} error={errorDiterima} />
        </Field>
      )}
      <div className="flex items-center justify-between gap-4 border-t border-ink-200 pt-3">
        <span className="font-medium">{arah === 'masuk' ? 'Total dibayar pelanggan' : 'Total dibayar toko ke pelanggan'}</span>
        <span className="text-xl font-semibold text-gold-700">{rupiah(total)}</span>
      </div>
    </div>
  )
}

