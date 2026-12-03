import { useEffect, useRef } from 'react'

export default function KonfirmasiSimpan({ formRef }) {
  const dialogRef = useRef(null)
  const lewati = useRef(false)
  useEffect(() => {
    const form = formRef.current
    const tangkap = (e) => {
      if (lewati.current) { lewati.current = false; return }
      if (e.defaultPrevented) return
      e.preventDefault(); e.stopImmediatePropagation()
      dialogRef.current.showModal()
    }
    form.addEventListener('submit', tangkap, true)
    return () => form.removeEventListener('submit', tangkap, true)
  }, [formRef])
  return (
    <dialog ref={dialogRef} onClose={() => { if (dialogRef.current.returnValue === 'simpan') formRef.current.requestSubmit() }} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-ink-900 shadow-xl backdrop:bg-black/50" onCancel={(e) => { e.preventDefault(); dialogRef.current.close('batal') }}>
      <form method="dialog" className="space-y-5">
        <h2 className="text-xl font-semibold">Simpan data?</h2>
        <p className="text-sm leading-6 text-ink-500">Periksa kembali data yang sudah diisi. Pilih “Ya, simpan” untuk melanjutkan.</p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" value="batal" onClick={() => dialogRef.current.close('batal')} className="rounded-xl border border-ink-200 px-5 py-2.5 text-sm font-medium">Batal, periksa lagi</button>
          <button type="button" value="simpan" onClick={() => { lewati.current = true; dialogRef.current.close('simpan') }} className="rounded-xl bg-gold-500 px-5 py-2.5 text-sm font-semibold text-ink-900">Ya, simpan</button>
        </div>
      </form>
    </dialog>
  )
}
