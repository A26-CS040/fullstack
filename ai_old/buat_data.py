"""Membuat data transaksi DUMMY (sintetis) untuk melatih dan menguji model.
Tidak memakai data asli toko. Jalankan:  python buat_data.py"""
import json
import uuid
from collections import Counter
from pathlib import Path

import numpy as np

rng = np.random.default_rng(42)  # benih tetap -> hasil selalu sama

P = {
    "saldoAwal": 25_000_000,
    "potonganBuybackPerGram": 20_000,
    "ongkosBikinPerGram": 150_000,
    "hargaPerGram": {"baru": 2_150_000, "lama": 2_050_000},
}
JUMLAH = 900
PERSEN_ANOMALI = 0.05


def bulat_ribu(x):
    return int(round(x / 1000.0) * 1000)


def berat_acak():
    return round(float(np.clip(rng.lognormal(1.3, 0.55), 0.5, 40)), 2)


def buat_penjualan(anomali):
    kategori = "baru" if rng.random() < 0.7 else "lama"
    std = P["hargaPerGram"][kategori]
    berat = berat_acak()
    harga = bulat_ribu(std * (1 + rng.normal(0, 0.004)))
    jenis_anomali = None
    if anomali:
        jenis_anomali = "diskon_berlebihan"
        harga = bulat_ribu(std * rng.uniform(0.70, 0.90))
    ongkos = P["ongkosBikinPerGram"] if kategori == "baru" else 0
    nilai_emas = round(berat * harga)
    total_ongkos = round(berat * ongkos)
    return {
        "id": str(uuid.uuid4()), "jenis": "penjualan", "kategori": kategori,
        "berat": berat, "total": nilai_emas + total_ongkos,
        "rincian": {"harga": harga, "ongkos": ongkos, "nilaiEmas": nilai_emas, "totalOngkos": total_ongkos},
        "label_anomali": int(anomali), "jenis_anomali": jenis_anomali,
    }


def buat_buyback(anomali):
    berat = berat_acak()
    harga = P["hargaPerGram"]["lama"]
    potongan = P["potonganBuybackPerGram"]
    kondisi, tambahan, berat_surat = "baik", 0, berat

    if rng.random() < 0.25:  # emas rusak atau ada bagian hilang (kejadian wajar)
        kondisi = str(rng.choice(["rusak", "hilang"]))
        tambahan = bulat_ribu(rng.uniform(30_000, 200_000))
        if kondisi == "hilang":
            berat_surat = round(berat + float(rng.uniform(0.1, 0.8)), 2)

    jenis_anomali = None
    if anomali:
        jenis_anomali = str(rng.choice(["potongan_rendah", "berat_kurang_tanpa_potongan", "harga_menyimpang"]))
        if jenis_anomali == "potongan_rendah":
            potongan = bulat_ribu(P["potonganBuybackPerGram"] * rng.uniform(0.0, 0.4))
        elif jenis_anomali == "berat_kurang_tanpa_potongan":
            kondisi, tambahan = "baik", 0
            berat_surat = round(berat + float(rng.uniform(0.5, 2.5)), 2)
        else:
            harga = bulat_ribu(harga * rng.uniform(1.10, 1.25))

    nilai_emas = round(berat * harga)
    potongan_standar = round(berat * potongan)
    return {
        "id": str(uuid.uuid4()), "jenis": "buyback", "kategori": "lama",
        "berat": berat, "total": nilai_emas - potongan_standar - tambahan,
        "rincian": {
            "beratSurat": berat_surat, "hargaLama": harga, "potonganPerGram": potongan,
            "potonganStandar": potongan_standar, "potonganTambahan": tambahan, "kondisi": kondisi,
        },
        "label_anomali": int(anomali), "jenis_anomali": jenis_anomali,
    }


data = []
for _ in range(JUMLAH):
    anomali = bool(rng.random() < PERSEN_ANOMALI)
    data.append(buat_buyback(anomali) if rng.random() < 0.35 else buat_penjualan(anomali))

folder = Path(__file__).parent / "data"
folder.mkdir(exist_ok=True)
(folder / "transaksi_dummy.json").write_text(
    json.dumps({"pengaturan": P, "data": data}, ensure_ascii=False, indent=1), encoding="utf-8"
)

print(f"Dibuat {len(data)} transaksi dummy.")
print("Jenis transaksi:", dict(Counter(t["jenis"] for t in data)))
print("Anomali:", dict(Counter(t["jenis_anomali"] for t in data if t["label_anomali"])))