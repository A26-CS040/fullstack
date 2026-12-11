import { useState } from "react";
import { Search, Gem } from "lucide-react";
import FormTambahStok from "../components/FormTambahStok";
import { useTransaksi } from "../context/TransaksiContext";
import FotoPerhiasan from "../components/FotoPerhiasan";
import { gram } from "../utils/format";

const filterTab = [
  ["semua", "Semua tersedia"],
  ["baru", "Barang baru"],
  ["lama", "Barang lama"],
  ["terjual", "Terjual"],
];

const jumlahGram = (arr) => arr.reduce((a, s) => a + s.berat, 0);

function Lencana({ children, warna }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${warna}`}
    >
      {children}
    </span>
  );
}

export default function Stok() {
  const { stok } = useTransaksi();
  const [filter, setFilter] = useState("semua");
  const [q, setQ] = useState("");
  const [diedit, setDiedit] = useState(null);

  const tersedia = stok.filter((s) => s.status === "tersedia");
  const baru = tersedia.filter((s) => s.kategori === "baru");
  const lama = tersedia.filter((s) => s.kategori === "lama");

  const tampil = stok.filter((s) => {
    const cocokFilter =
      filter === "terjual"
        ? s.status === "terjual"
        : s.status === "tersedia" &&
          (filter === "semua" || s.kategori === filter);
    const kata = q.trim().toLowerCase();
    const cocokCari =
      !kata ||
      s.nama.toLowerCase().includes(kata) ||
      s.kode.toLowerCase().includes(kata);
    return cocokFilter && cocokCari;
  });

  return (
    <div className="space-y-6">
      {/* Ringkasan */}
      <div className="grid gap-6 md:grid-cols-3">
        <div
          className="rounded-2xl bg-gold-500 p-6 text-ink-900"
          // style={{ backgroundColor}}
        >
          <div className="flex items-center gap-2 text-sm">
            <Gem size={16} /> Total stok tersedia
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight">
            {tersedia.length} item
          </p>
          <p className="mt-1 text-sm">{gram(jumlahGram(tersedia))}</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <p className="text-sm text-ink-500">Barang baru</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight">
            {baru.length} item
          </p>
          <p className="mt-1 text-sm text-ink-400">{gram(jumlahGram(baru))}</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-6">
          <p className="text-sm text-ink-500">Barang lama (hasil buyback)</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight">
            {lama.length} item
          </p>
          <p className="mt-1 text-sm text-ink-400">{gram(jumlahGram(lama))}</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Tabel stok */}
        <div className="rounded-2xl border border-ink-100 bg-white p-6 xl:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap rounded-xl bg-ink-50 p-1">
              {filterTab.map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setFilter(id)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    filter === id
                      ? "bg-ink-900 text-gold-300"
                      : "text-ink-500 hover:text-ink-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
              />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari nama atau kode..."
                className="w-56 rounded-xl border border-ink-200 bg-ink-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
                  <th className="pb-3 font-medium">Kode</th>
                  <th className="pb-3 font-medium">Perhiasan</th>
                  <th className="pb-3 font-medium">Kategori</th>
                  <th className="pb-3 text-right font-medium">Berat</th>
                  <th className="pb-3 font-medium pl-4">Kadar</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {tampil.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 font-mono text-xs text-ink-500">
                      {s.kode}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <FotoPerhiasan
                          item={s}
                          className="h-14 !w-14 shrink-0"
                        />
                        <div>
                          <p className="font-medium">{s.nama}</p>
                          <p className="text-xs text-ink-400">
                            {s.sumber === "buyback"
                              ? "Dari buyback"
                              : "Dari pabrik"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <Lencana
                        warna={
                          s.kategori === "baru"
                            ? "bg-gold-50 text-gold-700"
                            : "bg-ink-100 text-ink-700"
                        }
                      >
                        {s.kategori === "baru" ? "Baru" : "Lama"}
                      </Lencana>
                    </td>
                    <td className="py-3 text-right font-medium">
                      {gram(s.berat)}
                    </td>
                    <td className="py-3 pl-4">{s.kadar}</td>
                    <td className="py-3">
                      <Lencana
                        warna={
                          s.status === "tersedia"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }
                      >
                        {s.status === "tersedia" ? "Tersedia" : "Terjual"}
                      </Lencana>
                    </td>
                    <td className="py-3 pl-3">
                      {s.status === "tersedia" && (
                        <button
                          type="button"
                          onClick={() => setDiedit(s)}
                          aria-label={`Edit ${s.nama} ${s.kode}`}
                          className="text-sm font-medium text-gold-700 underline"
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {tampil.length === 0 && (
              <div className="mt-4 rounded-xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400">
                Tidak ada item yang cocok.
              </div>
            )}
          </div>
        </div>

        {/* Form tambah stok */}
        <div className="h-fit rounded-2xl border border-ink-100 bg-white p-6 xl:col-span-2">
          <h2 className="text-base font-semibold">
            {diedit ? `Edit stok ${diedit.kode}` : "Tambah stok barang baru"}
          </h2>
          <p className="mb-5 mt-1 text-sm text-ink-500">
            {diedit
              ? "Ubah data perhiasan dan foto display."
              : "Untuk perhiasan baru dari pabrik. Emas hasil buyback masuk otomatis."}
          </p>
          <FormTambahStok
            key={diedit?.id ?? "tambah"}
            item={diedit}
            selesai={() => setDiedit(null)}
          />
        </div>
      </div>
    </div>
  );
}
