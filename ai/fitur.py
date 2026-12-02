"""Pembuat fitur. Dipakai bersama oleh pelatihan (latih.py) dan layanan (app.py)
agar data latih dan data produksi diolah dengan cara yang persis sama."""
import math

FITUR = [
    "is_buyback",
    "rasio_harga",              # harga per gram dibanding harga standar
    "rasio_potongan",           # potongan per gram dibanding potongan standar
    "rasio_potongan_tambahan",  # potongan tambahan dibanding nilai emas
    "rasio_selisih_berat",      # (berat surat - berat timbang) / berat surat
    "log_berat",
    "log_total",
]


def _angka(nilai, cadangan=0.0):
    try:
        v = float(nilai)
    except (TypeError, ValueError):
        return cadangan
    return v if math.isfinite(v) else cadangan


def _positif(nilai, cadangan=1.0):
    v = _angka(nilai, cadangan)
    return v if v > 0 else cadangan


def fitur_satu(t, p):
    """t: satu transaksi (format API). p: pengaturan harga (format API).
    Mengembalikan daftar 7 angka sesuai urutan FITUR."""
    r = t.get("rincian") or {}
    berat = max(_angka(t.get("berat")), 0.0)
    total = max(_angka(t.get("total")), 0.0)
    harga_std = p.get("hargaPerGram") or {}

    if t.get("jenis") == "buyback":
        std_harga = _positif(harga_std.get("lama"))
        std_potongan = _positif(p.get("potonganBuybackPerGram"))
        harga = _positif(r.get("hargaLama"), std_harga)
        potongan = max(_angka(r.get("potonganPerGram"), std_potongan), 0.0)
        nilai_emas = berat * harga
        tambahan = max(_angka(r.get("potonganTambahan")), 0.0)
        surat = _angka(r.get("beratSurat"))
        return [
            1.0,
            harga / std_harga,
            potongan / std_potongan,
            tambahan / nilai_emas if nilai_emas > 0 else 0.0,
            (surat - berat) / surat if surat > 0 else 0.0,
            math.log1p(berat),
            math.log1p(total),
        ]

    kategori = "lama" if t.get("kategori") == "lama" else "baru"
    std_harga = _positif(harga_std.get(kategori))
    harga = _positif(r.get("harga"), std_harga)
    return [0.0, harga / std_harga, 1.0, 0.0, 0.0, math.log1p(berat), math.log1p(total)]