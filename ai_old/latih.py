"""Melatih model Isolation Forest dan mencetak hasil evaluasi.
Jalankan setelah buat_data.py:  python latih.py"""
import datetime
import json
from collections import defaultdict
from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.metrics import confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

from fitur import FITUR, fitur_satu

DASAR = Path(__file__).parent
berkas = DASAR / "data" / "transaksi_dummy.json"
if not berkas.exists():
    raise SystemExit("Data belum ada. Jalankan dulu: python buat_data.py")

isi = json.loads(berkas.read_text(encoding="utf-8"))
p, data = isi["pengaturan"], isi["data"]

X = np.array([fitur_satu(t, p) for t in data])
y = np.array([t["label_anomali"] for t in data])
idx_latih, idx_uji = train_test_split(
    np.arange(len(data)), test_size=0.3, random_state=42, stratify=y
)

# Tanpa label: model hanya belajar seperti apa transaksi yang "wajar"
model = IsolationForest(n_estimators=300, contamination=0.05, random_state=42)
model.fit(X[idx_latih])

pred = (model.predict(X[idx_uji]) == -1).astype(int)
y_uji = y[idx_uji]

print(f"Data latih: {len(idx_latih)}, data uji: {len(idx_uji)} ({int(y_uji.sum())} anomali)")
print(f"Precision: {precision_score(y_uji, pred, zero_division=0):.3f}")
print(f"Recall   : {recall_score(y_uji, pred, zero_division=0):.3f}")
print(f"F1       : {f1_score(y_uji, pred, zero_division=0):.3f}")
print("Confusion matrix [[TN, FP], [FN, TP]]:")
print(confusion_matrix(y_uji, pred))

# Seberapa banyak tiap jenis anomali tertangkap
per_jenis = defaultdict(lambda: [0, 0])
for i, ke_uji in enumerate(idx_uji):
    if y_uji[i] == 1:
        jenis = data[ke_uji]["jenis_anomali"]
        per_jenis[jenis][0] += pred[i]
        per_jenis[jenis][1] += 1
print("Anomali tertangkap per jenis:")
for jenis, (kena, jumlah) in per_jenis.items():
    print(f"  {jenis}: {kena} dari {jumlah}")

print("\nCATATAN: data dan anomalinya sintetis. Angka di atas menunjukkan model mengenali pola yang")
print("sengaja disisipkan, belum membuktikan kemampuan mendeteksi kecurangan nyata.")

(DASAR / "model").mkdir(exist_ok=True)
joblib.dump(
    {
        "model": model,
        "fitur": FITUR,
        "versi": "isolation-forest-v1",
        "dilatih": datetime.datetime.now().isoformat(timespec="seconds"),
    },
    DASAR / "model" / "isolation_forest.joblib",
)
print("\nModel disimpan: model/isolation_forest.joblib")