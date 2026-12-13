import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, Trash2, ShoppingCart } from "lucide-react";
import { useTransaksi } from "../context/TransaksiContext";
import { usePengaturan } from "../context/PengaturanContext";
import { hitungPenjualan } from "../utils/hitung";
import { rupiah, gram } from "../utils/format";
import { galatForm } from "../utils/galat";
import FotoPerhiasan from "./FotoPerhiasan";
import Pembayaran from "./Pembayaran";
import KonfirmasiSimpan from "./KonfirmasiSimpan";
import Field from "./Field";
import InputRupiah from "./InputRupiah";

const hargaItem = (s, p) =>
  hitungPenjualan({
    berat: s.berat,
    harga: p.hargaPerGram[s.kategori],
    ongkos: p.ongkosBikinPerGram,
    barangBaru: s.kategori === "baru",
  });

export default function KasirPenjualan() {
  const { stok, tambahPenjualan } = useTransaksi();
  const { pengaturan } = usePengaturan();
  const [q, setQ] = useState("");
  const [keranjang, setKeranjang] = useState([]);
  const [diterima, setDiterima] = useState("");
  const [noSurat, setNoSurat] = useState("");
  const [proses, setProses] = useState(false);
  const konfirmasiRef = useRef(null);
  const [error, setError] = useState({});
  const [sukses, setSukses] = useState("");

  const tersedia = stok.filter(
    (s) => s.status === "tersedia" && !keranjang.some((k) => s.id === k.id),
  );
  const tampil = tersedia.filter((s) =>
    `${s.nama} ${s.kode}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const total = keranjang.reduce(
    (n, k) => n + Number(k.totalAkhir || k.hargaHitung),
    0,
  );
  const tambah = (s) => {
    const h = hargaItem(s, pengaturan);
    setKeranjang((k) => [
      ...k,
      { ...s, ...h, hargaHitung: h.total, totalAkhir: "" },
    ]);
    setSukses("");
  };
  const simpan = async (e) => {
    e.preventDefault();
    const err = {};
    if (!keranjang.length)
      err.umum = "Pilih minimal satu perhiasan dari katalog.";
    if (keranjang.some((k) => !(Number(k.totalAkhir || k.hargaHitung) > 0)))
      err.totalAkhir = "Harga akhir setiap item harus lebih dari 0.";
    if (Number(diterima) < total)
      err.uangDiterima = "Uang diterima harus sama atau lebih dari total.";
    setError(err);
    setSukses("");
    if (Object.keys(err).length) return;
    setProses(true);
    try {
      const hasil = await tambahPenjualan({
        items: keranjang.map((k) => ({
          stokId: k.id,
          ...(k.totalAkhir ? { totalAkhir: Number(k.totalAkhir) } : {}),
        })),
        uangDiterima: Number(diterima),
        noSurat,
      });
      setSukses(
        `${hasil.transaksi?.length ?? keranjang.length} perhiasan berhasil dijual. Total ${rupiah(total)}.`,
      );
      setKeranjang([]);
      setDiterima("");
      setNoSurat("");
    } catch (err) {
      setError(galatForm(err, ["items", "uangDiterima"]));
    } finally {
      setProses(false);
    }
  };
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
      <section>
        <label className="relative block">
          <span className="sr-only">Cari perhiasan</span>
          <Search size={18} className="absolute left-3 top-3 text-ink-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama atau kode perhiasan..."
            className="w-full rounded-xl border border-ink-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-gold-500"
          />
        </label>
        <p className="mt-1 text-sm leading-6 text-ink-500">
          Pilih perhiasan yang dibeli pelanggan. Klik kartu untuk menambahkannya
          ke keranjang.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {tampil.map((s) => {
            const h = hargaItem(s, pengaturan);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => tambah(s)}
                className="group overflow-hidden rounded-2xl border border-ink-100 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-gold-500 hover:shadow-md focus-visible:outline-2 focus-visible:outline-gold-500"
              >
                <FotoPerhiasan item={s} />
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-500">
                    <span>{s.kode}</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                      Tersedia
                    </span>
                  </div>
                  <p className="mt-2 font-semibold">{s.nama}</p>
                  <p className="mt-1 text-sm text-ink-500">
                    {s.kategori === "baru" ? "Barang baru" : "Barang lama"} ·{" "}
                    {gram(s.berat)} · {s.kadar}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-ink-100 pt-3">
                    <span className="font-semibold text-gold-700">
                      {rupiah(h.total)}
                    </span>
                    <span className="flex items-center gap-1 text-sm font-medium text-ink-500 group-hover:text-gold-700">
                      <Plus size={17} /> Tambah
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        {!tampil.length && (
          <p className="mt-6 rounded-xl border border-dashed border-ink-200 p-8 text-center text-sm text-ink-400">
            Tidak ada stok yang cocok.{" "}
            {tersedia.length === 0 && (
              <>
                Tambah stok lewat{" "}
                <Link className="text-gold-700 underline" to="/app/stok">
                  menu Stok
                </Link>
                .
              </>
            )}
          </p>
        )}
      </section>
      <form
        ref={konfirmasiRef}
        onSubmit={simpan}
        className="h-fit space-y-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-sm lg:sticky lg:top-6"
      >
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ShoppingCart size={20} /> Keranjang ({keranjang.length})
        </h2>
        {sukses && (
          <p
            role="status"
            className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            {sukses}
          </p>
        )}
        {error.umum && (
          <p
            role="alert"
            className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error.umum}
          </p>
        )}
        {!keranjang.length && !sukses && (
          <p className="rounded-xl border border-dashed border-ink-200 px-4 py-8 text-center text-sm leading-6 text-ink-400">
            Keranjang masih kosong.
            <br />
            Pilih perhiasan dari katalog.
          </p>
        )}
        {keranjang.map((k) => (
          <div
            key={k.id}
            className="border-b border-ink-100 pb-4 last:border-0"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">{k.nama}</p>
                <p className="text-xs text-ink-400">
                  {k.kode} · {gram(k.berat)} · {k.kadar}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Hapus ${k.nama} dari keranjang`}
                onClick={() =>
                  setKeranjang(keranjang.filter((x) => x.id !== k.id))
                }
                className="p-1 text-rose-600"
              >
                <Trash2 size={17} />
              </button>
            </div>
            <p className="mt-2 text-xs text-ink-500">
              Harga hitung: {rupiah(k.hargaHitung ?? k.total)}
              {k.totalOngkos > 0 &&
                ` (termasuk ongkos ${rupiah(k.totalOngkos)})`}
            </p>
            <Field
              label="Harga akhir item ini (opsional)"
              hint="Kosongkan untuk memakai harga hitung. Tidak mengubah pengaturan harga toko."
            >
              <InputRupiah
                name={`harga-${k.id}`}
                value={k.totalAkhir}
                onChange={(e) =>
                  setKeranjang(
                    keranjang.map((x) =>
                      x.id === k.id ? { ...x, totalAkhir: e.target.value } : x,
                    ),
                  )
                }
              />
            </Field>
          </div>
        ))}
        Nomor surat emas (opsional)
        {error.totalAkhir && (
          <p className="text-xs text-rose-600">{error.totalAkhir}</p>
        )}
        <Field label="Nomor surat emas (opsional)">
          <input
            name="noSurat"
            value={noSurat}
            onChange={(e) => setNoSurat(e.target.value)}
            className="w-full rounded-xl border border-ink-200 p-2.5 text-sm"
          />
        </Field>
        <Pembayaran
          total={total}
          diterima={diterima}
          setDiterima={setDiterima}
          errorDiterima={error.uangDiterima}
        />
        <button
          type="submit"
          disabled={proses || !keranjang.length}
          className="w-full rounded-xl bg-gold-500 py-3 text-sm font-semibold text-ink-900 hover:bg-gold-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {proses ? "Menyimpan..." : "Simpan penjualan"}
        </button>
        <KonfirmasiSimpan formRef={konfirmasiRef} />
      </form>
    </div>
  );
}
