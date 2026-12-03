// eslint-disable-next-line react-refresh/only-export-components
export const inputClass = (error) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-gold-500 ${
    error ? 'border-rose-400' : 'border-ink-200'
  }`

export default function Field({ label, error, hint, wajib = false, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}{wajib && <span className="text-rose-600"> *</span>}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  )
}