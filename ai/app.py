"""Layanan analitik: menerima transaksi dari backend, mengembalikan skor keanehan.
Jalankan:  uvicorn app:app --host 127.0.0.1 --port 8000"""
import hmac
import os
from contextlib import asynccontextmanager
from pathlib import Path

import joblib
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from fitur import FITUR, fitur_satu

load_dotenv()
KUNCI = os.environ.get("AI_API_KEY", "")
if len(KUNCI) < 16:
    raise RuntimeError("AI_API_KEY belum diisi (minimal 16 karakter) di file .env layanan ini.")

BERKAS_MODEL = Path(__file__).parent / "model" / "isolation_forest.joblib"
status = {"paket": None, "pesan": "Model belum dimuat."}


@asynccontextmanager
async def lifespan(app):
    if BERKAS_MODEL.exists():
        paket = joblib.load(BERKAS_MODEL)  # hanya muat model buatan sendiri (joblib = pickle)
        if paket.get("fitur") == FITUR:
            status["paket"], status["pesan"] = paket, "Model siap."
        else:
            status["pesan"] = "Fitur model tidak cocok dengan kode. Latih ulang: python latih.py"
    else:
        status["pesan"] = "Model belum dilatih. Jalankan: python buat_data.py lalu python latih.py"
    yield


app = FastAPI(title="Layanan Analitik Toko Emas", lifespan=lifespan)


def periksa_kunci(kunci):
    if not kunci or not hmac.compare_digest(kunci.encode(), KUNCI.encode()):
        raise HTTPException(status_code=401, detail="Kunci API tidak valid.")


class Permintaan(BaseModel):
    pengaturan: dict
    transaksi: list[dict] = Field(max_length=2000)


@app.get("/kesehatan")
def kesehatan():
    return {"status": "ok", "modelSiap": status["paket"] is not None, "pesan": status["pesan"]}


@app.post("/analisis/transaksi")
def analisis(req: Permintaan, x_api_key: str | None = Header(default=None)):
    periksa_kunci(x_api_key)
    paket = status["paket"]
    if paket is None:
        raise HTTPException(status_code=503, detail=status["pesan"])

    sasaran = [t for t in req.transaksi if t.get("jenis") in ("penjualan", "buyback") and t.get("id")]
    if not sasaran:
        return {"versiModel": paket["versi"], "hasil": []}

    try:
        X = [fitur_satu(t, req.pengaturan) for t in sasaran]
    except (AttributeError, TypeError):
        raise HTTPException(status_code=422, detail="Data transaksi atau pengaturan tidak dapat diolah.")

    model = paket["model"]
    skor = -model.score_samples(X)  # makin tinggi = makin tidak wajar
    pred = model.predict(X)         # -1 = anomali
    return {
        "versiModel": paket["versi"],
        "hasil": [
            {"id": str(t["id"]), "skor": round(float(s), 4), "anomali": bool(k == -1)}
            for t, s, k in zip(sasaran, skor, pred)
        ],
    }