# Pembukuan Digital Toko Emas Cahaya Alam

Prototipe (MVP) aplikasi pembukuan berbasis web untuk **Toko Emas Cahaya Alam**. Aplikasi ini menggantikan pencatatan manual di buku untuk transaksi penjualan, *buyback*, kas, dan stok perhiasan, serta menyusun laporan harian secara otomatis.

Proyek Capstone **Asah 2026** (led by Dicoding, supported by GoTo), Tim **A26-CS040**.

> **Status:** prototipe untuk demonstrasi dan validasi, **bukan sistem produksi**. Seluruh data yang dipakai adalah data dummy.

## Latar belakang

Pencatatan keuangan dan stok yang masih manual rentan *human error*: selisih hitung kas dan perhiasan kecil yang hilang tanpa tercatat sulit dilacak. Aplikasi ini memusatkan pencatatan dan menghitung saldo kas serta stok secara otomatis, sehingga selisih lebih mudah ditemukan.

## Fitur

- **Landing page** dan halaman masuk (login).
- **Peran pengguna:** owner (akses penuh) dan karyawan (mencatat transaksi dan melihat laporan; tidak bisa mengubah pengaturan).
- **Penjualan:** katalog stok berfoto, pencarian, keranjang, dan penyesuaian harga per transaksi. Harga awal dihitung dari berat, harga per gram, dan ongkos bikin untuk barang baru.
- **Buyback:** catat perhiasan dan foto dari pelanggan. Nilai awal dihitung setelah potongan; nilai akhir dapat disesuaikan. Barang dan foto masuk ke stok barang lama.
- **Pembayaran tunai:** mencatat uang diterima dan kembalian.
- **Kas masuk dan kas keluar** dengan kategori.
- **Stok perhiasan:** barang baru dan barang lama dipisah. Stok bertambah saat buyback dan berkurang saat penjualan. Item yang sudah terjual tidak bisa dijual dua kali.
- **Laporan harian otomatis:** saldo awal, uang masuk dan keluar, saldo akhir, dan mutasi stok per tanggal.
- **Dashboard** dengan ringkasan dan grafik arus kas.
- **Riwayat transaksi** (filter jenis, tanggal, pencarian) dan **log aktivitas** (siapa mengerjakan apa dan kapan).
- **Pengaturan harga** yang bisa diubah owner (harga per gram, potongan buyback, ongkos bikin, saldo awal).
- Tampilan **mode terang dan malam**.

Semua perhitungan nominal dilakukan di **server**. Browser hanya mengirim data mentah.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React (Vite), Tailwind CSS, React Router, Recharts, Lucide |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL 16 (lewat Docker) |
| Autentikasi | JWT, kata sandi di-*hash* dengan bcrypt |

## Struktur folder

```
fullstack/
├── backend/     API server (Express) dan skrip database
│   ├── src/        kode server (routes, middleware, utils)
│   ├── sql/        skema database
│   ├── scripts/    db-init, seed, dan pengujian otomatis
│   └── docker-compose.yml
└── frontend/    aplikasi web (React)
    └── src/
```

## Prasyarat

- Node.js 20 atau lebih baru (`node -v`)
- Docker Desktop (untuk database PostgreSQL)
- Git

## Cara menjalankan

Jalankan backend lebih dulu, baru frontend. Perintah di bawah untuk Windows (Command Prompt).

### 1. Backend

```bash
cd backend
npm install
copy .env.example .env
```

Buka file `.env` lalu isi nilainya (lihat tabel variabel di bawah). Buat `JWT_SECRET` dengan perintah:

```bash
node -p "require('crypto').randomBytes(32).toString('hex')"
```

Nyalakan database, buat tabel, isi data awal, lalu jalankan server:

```bash
docker compose up -d
npm run db:init
npm run db:seed
npm run dev
```

Server berjalan di `http://localhost:3000`. Cek di `http://localhost:3000/api/kesehatan`, harus menampilkan `{"status":"ok",...}`.

> `npm run db:init` **menghapus semua tabel lalu membuatnya lagi**. Jangan dijalankan pada data yang masih dibutuhkan.

Database berjalan di port **5433** (bukan 5432) agar tidak bentrok dengan PostgreSQL lain di komputer. Pastikan `DATABASE_URL` di `.env` memakai port yang sama dengan `docker-compose.yml`.

### 2. Frontend

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173`. Backend hanya menerima permintaan dari alamat ini (`CORS_ORIGIN`). Jika Vite memakai port lain, sesuaikan `CORS_ORIGIN` di `backend/.env`.

Alamat API default adalah `http://localhost:3000/api`. Untuk server lain, buat file `frontend/.env`:

```
VITE_API_URL=https://alamat-backend-anda/api
```

Untuk deploy frontend di Vercel, atur **Root Directory** ke `frontend` agar `frontend/vercel.json` digunakan. Setelah deploy, buka `/masuk` langsung di tab baru dan refresh untuk memastikan route React Router tidak mengembalikan 404 dari Vercel.

### 3. Masuk ke aplikasi

Akun dibuat oleh `npm run db:seed`:

| Nama pengguna | Peran | Kata sandi |
|---|---|---|
| `owner` | Owner | nilai `SEED_OWNER_PASSWORD` di `backend/.env` |
| `karyawan` | Karyawan | nilai `SEED_KARYAWAN_PASSWORD` di `backend/.env` |

Untuk mengganti kata sandi, ubah nilainya di `.env` lalu jalankan `npm run db:seed` lagi.

## Foto dan pembayaran

- Jalankan `npm run db:migrasi` sekali setelah pembaruan ini. Migrasi hanya menambah kolom; tidak menghapus data.
- Foto stok dan buyback: JPG, PNG, atau WebP maksimal 2 MB. File disimpan di `backend/uploads/`, dengan nama acak dari server, dan hanya dapat dibaca setelah login. Sertakan folder ini dalam pencadangan bersama database.
- Foto opsional. Item tanpa foto menampilkan ikon pengganti.
- Seluruh transaksi dicatat sebagai tunai. Uang diterima dan kembalian dicatat pada penjualan.
- Harga akhir yang disesuaikan hanya berlaku untuk transaksi tersebut. Harga hasil hitung tetap disimpan untuk pemeriksaan owner.

## Variabel lingkungan (`backend/.env`)

| Variabel | Fungsi |
|---|---|
| `PORT` | Port server (bawaan 3000) |
| `DATABASE_URL` | Alamat koneksi PostgreSQL |
| `JWT_SECRET` | Kunci penanda tangan token login, **minimal 32 karakter** |
| `JWT_EXPIRES` | Masa berlaku token (bawaan `12h`) |
| `CORS_ORIGIN` | Alamat frontend yang diizinkan |
| `SEED_OWNER_PASSWORD` | Kata sandi akun owner saat seed |
| `SEED_KARYAWAN_PASSWORD` | Kata sandi akun karyawan saat seed |
| `ALLOW_DEMO_TOOLS` | `true` mengaktifkan alat demo (isi data contoh dan reset). **Wajib `false` di server sungguhan.** |

File `.env` berisi rahasia dan **tidak boleh di-commit**. Gunakan `.env.example` sebagai acuan.

## Chatbot GoldTrack

`POST /api/analitik/chat` khusus owner. Chatbot membaca PostgreSQL setiap kali menjawab; tidak memakai snapshot, layanan RAG, atau Gemini. Perubahan data muncul pada pertanyaan berikutnya tanpa impor ulang.

- Penjualan: omzet dan jumlah transaksi. Periode: hari ini, kemarin, minggu ini (mulai Senin), bulan ini, satu tanggal `YYYY-MM-DD`, atau dua tanggal dipisahkan `sampai` (inklusif, maksimal 366 hari). Semua tanggal menggunakan WIB.
- Kategori terlaris: tentukan periode dan pilih jumlah transaksi, berat, atau omzet. Kategori stok/penjualan mengikuti skema: baru atau lama.
- Stok saat ini: jumlah barang dan berat total untuk barang berstatus tersedia. Prediksi tetap menggunakan fitur Prediksi, bukan chat.

Uji integrasi: siapkan database PostgreSQL disposable bernama `goldtrack_chat_uji` dengan `backend/sql/schema.sql`, tetapkan `CHATBOT_TEST_DATABASE_URL` ke database tersebut, lalu jalankan `npm run uji:chatbot` dari `backend/`. Jangan pakai database toko. Uji frontend: `node --test src/chatbot.test.js` dari `frontend/`.

## Pengujian

Pengujian otomatis API (login, perhitungan, aturan stok, rekap, hak akses). Biarkan `npm run dev` menyala, lalu di terminal lain:

```bash
cd backend
npm run uji
```

> Skrip ini **mereset data** (transaksi, log, dan stok tambahan) lalu mengembalikan stok ke data awal. Skrip menolak berjalan jika alamat API bukan `localhost`.

Hasil yang diharapkan: seluruh baris berstatus `LULUS`, dan penutupnya `0 gagal`.

## Ringkasan API

Semua alamat berawalan `/api`. Selain `/kesehatan` dan `/auth/masuk`, semuanya butuh header `Authorization: Bearer <token>`.

| Metode | Alamat | Keterangan |
|---|---|---|
| GET | `/kesehatan` | Cek server dan database |
| POST | `/auth/masuk` | Login, mengembalikan token |
| GET | `/auth/saya` | Cek token masih berlaku |
| GET | `/pengaturan` | Baca harga dan potongan |
| PUT | `/pengaturan` | Ubah pengaturan (**owner**) |
| GET, POST | `/stok` | Daftar stok, tambah barang baru |
| GET, PUT | `/stok/:id` | Detail dan edit stok; PUT menerima nama, berat, kadar, serta foto opsional (`multipart/form-data` atau JSON tanpa foto) |
| GET | `/foto/:nama` | Baca foto stok setelah login; field `foto` berisi nama file atau null |
| GET | `/transaksi` | Daftar transaksi (filter `jenis`, `dari`, `sampai`, `q`) |
| POST | `/transaksi/penjualan` | Catat penjualan |
| POST | `/transaksi/buyback` | Catat buyback |
| POST | `/transaksi/kas` | Catat kas masuk atau keluar |
| GET | `/rekap?tanggal=YYYY-MM-DD` | Rekap harian (zona waktu WIB) |
| GET | `/rekap/arus-kas?hari=14` | Data grafik arus kas |
| GET | `/log` | Log aktivitas |
| POST | `/demo/isi-contoh`, `/demo/reset` | Alat demo (**owner**, jika `ALLOW_DEMO_TOOLS=true`) |

## Catatan keamanan dan batasan

- Ini **prototipe**. Belum ada pembatas percobaan login (*rate limiting*), HTTPS, atau pencadangan data otomatis.
- Sebelum dipasang di server sungguhan: ganti semua kata sandi dan `JWT_SECRET`, set `ALLOW_DEMO_TOOLS=false`, dan gunakan HTTPS.
- Token login disimpan di `sessionStorage` browser (hilang saat tab ditutup).
- Belum ada fitur ubah atau hapus transaksi. Kesalahan input dikoreksi dengan transaksi baru, sehingga riwayat tidak berubah diam-diam.
- Tidak ada integrasi *payment gateway*, barcode/QR, maupun aplikasi *mobile* pelanggan.
- Komponen analitik dan deteksi anomali (learning path DS dan AE) masih dalam pengerjaan dan belum ada di repositori ini.

## Tim A26-CS040

| ID Peserta | Nama |
|---|---|
| FS009B6Y1513 | Ray Edison Salvator Sihombing |
| FS012B6Y0728 | Hazim Alfaris |
| DS009B6Y1228 | Muhammad Rafi Danendra Putra |
| DS012B6X1849 | Arsila Ainun Fadilah |
| AE009B6Y1772 | Wicaksono Hanif Supriyanto |
| AE009B6Y0133 | Alexandro Kalindra Enggarrinoputra |

UMKM mitra: Toko Emas Cahaya Alam. PIC: Ilham Yasir.
