# GoldTrack RAG service

Layanan terpisah FastAPI. `GET /` publik; `POST /chat` membutuhkan header `X-API-Key` yang cocok dengan `RAG_API_KEY`. Kunci kosong menolak semua permintaan. Simpan kunci hanya di backend tepercaya, bukan frontend atau repository; batasi akses jaringan dan gunakan HTTPS. CORS terbuka bukan mekanisme autentikasi.

## Data dan privasi

Knowledge base snapshot berisi 59 chunk; historis meliputi 2024-01-01 hingga 2026-12-31 dan prediksi untuk 2027-01-01 hingga 2027-01-07. Data bukan kondisi terkini. Tidak ada pembaruan otomatis. Startup mengirim seluruh chunk ke Gemini bila `GEMINI_API_KEY` dikonfigurasi dan cache tidak valid. Setiap chat mengirim pertanyaan dan chunk terambil ke Gemini; jangan aktifkan tanpa persetujuan untuk pengiriman data tersebut. Jawaban AI dan penolakan topik tidak dijamin; periksa hasil sebelum dipakai mengambil keputusan.

Cache FAISS menyertakan hash isi, jumlah chunk, dan model embedding. Lokasi default `rag_service/data/`; atur `RAG_CACHE_DIR` ke direktori writable persisten untuk mempertahankan cache antar-restart. Hanya gunakan cache pada disk tepercaya. Health melaporkan `indexSiap` dan `geminiSiap`; saat startup gagal atau Gemini tidak tersedia, chat mengembalikan fallback HTTP 200 dengan `sources: []`.

## Jalankan

Dari direktori `ai_engineer`, Python 3.12. Saat startup, layanan memuat `rag_service/.env` secara otomatis. Environment yang sudah disetel pada proses/container memiliki prioritas atas nilai di file tersebut. Jangan commit `.env`; untuk deployment, atur secrets pada platform hosting.

```sh
python -m pip install -r rag_service/requirements.txt
python -m uvicorn rag_service.app:app --host 127.0.0.1 --port 7860
```

Contoh setelah menetapkan kedua variabel lingkungan:

```sh
curl http://127.0.0.1:7860/
curl -X POST http://127.0.0.1:7860/chat -H "Content-Type: application/json" -H "X-API-Key: $RAG_API_KEY" -d '{"question":"Kategori perhiasan apa yang paling banyak terjual?"}'
```

Docker build **dari root `ai_engineer`** agar knowledge base ikut tersalin:

```sh
docker build -f rag_service/Dockerfile -t goldtrack-rag .
docker run --rm -p 7860:7860 -e GEMINI_API_KEY -e RAG_API_KEY goldtrack-rag
```

Dockerfile-specific `Dockerfile.dockerignore` membatasi build context pada aplikasi, dependensi, dan knowledge base. Jangan memodifikasi aturan tersebut untuk menyertakan rahasia lokal.

## Tes

```sh
python -m pytest rag_service/tests -q
python rag_service/test_rag.py
```

Tes otomatis menggunakan mock dan tidak memanggil Gemini. Skrip kedua hanya mencetak 10 pertanyaan di luar konteks secara default. Untuk evaluasi manual setelah layanan dikonfigurasi, jalankan `python rag_service/test_rag.py --run`; skrip ini membuat request nyata, dan layanan akan mengirim data ke Gemini. Periksa jawaban satu per satu; tidak ada hasil live yang diklaim di sini.
