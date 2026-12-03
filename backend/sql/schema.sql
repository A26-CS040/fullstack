-- Skema database Toko Emas Cahaya Alam (prototipe MVP).
-- PERHATIAN: menjalankan file ini menghapus semua tabel lalu membuatnya lagi.

DROP TABLE IF EXISTS cek_fisik, log_aktivitas, transaksi, stok, pengaturan, pengguna CASCADE;
DROP SEQUENCE IF EXISTS stok_kode_seq;

-- Penomoran kode stok: CA-0001, CA-0002, ...
CREATE SEQUENCE stok_kode_seq START 1;

CREATE TABLE pengguna (
  id            SERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  nama          TEXT NOT NULL,
  peran         TEXT NOT NULL CHECK (peran IN ('owner', 'karyawan')),
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Hanya boleh ada satu baris (id = 1)
CREATE TABLE pengaturan (
  id                        INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  saldo_awal                BIGINT NOT NULL CHECK (saldo_awal >= 0),
  harga_baru                BIGINT NOT NULL CHECK (harga_baru > 0),
  harga_lama                BIGINT NOT NULL CHECK (harga_lama > 0),
  potongan_buyback_per_gram BIGINT NOT NULL CHECK (potongan_buyback_per_gram >= 0),
  ongkos_bikin_per_gram     BIGINT NOT NULL CHECK (ongkos_bikin_per_gram >= 0),
  diubah_pada               TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO pengaturan
  (id, saldo_awal, harga_baru, harga_lama, potongan_buyback_per_gram, ongkos_bikin_per_gram)
VALUES (1, 25000000, 2150000, 2050000, 20000, 150000);

CREATE TABLE stok (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode         TEXT NOT NULL UNIQUE
               DEFAULT ('CA-' || lpad(nextval('stok_kode_seq')::text, 4, '0')),
  nama         TEXT NOT NULL,
  kategori     TEXT NOT NULL CHECK (kategori IN ('baru', 'lama')),
  berat        NUMERIC(10,2) NOT NULL CHECK (berat > 0),
  kadar        TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'terjual')),
  sumber       TEXT NOT NULL CHECK (sumber IN ('pabrik', 'buyback')),
  stok_awal    BOOLEAN NOT NULL DEFAULT FALSE,  -- TRUE = stok yang sudah ada sebelum aplikasi dipakai
  waktu_masuk  TIMESTAMPTZ NOT NULL DEFAULT now(),
  waktu_keluar TIMESTAMPTZ,
  transaksi_id UUID,
  foto_nama    TEXT
);

CREATE TABLE transaksi (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  waktu        TIMESTAMPTZ NOT NULL DEFAULT now(),
  jenis        TEXT NOT NULL CHECK (jenis IN ('penjualan', 'buyback', 'kas_masuk', 'kas_keluar')),
  nama         TEXT NOT NULL,
  kategori     TEXT CHECK (kategori IN ('baru', 'lama')),
  berat        NUMERIC(10,2) CHECK (berat > 0),
  kadar        TEXT,
  no_surat     TEXT,
  kategori_kas TEXT,
  catatan      TEXT,
  total        BIGINT NOT NULL CHECK (total > 0),
  rincian      JSONB NOT NULL DEFAULT '{}',
  stok_id      UUID REFERENCES stok(id),
  kode_stok    TEXT,
  metode_pembayaran TEXT NOT NULL DEFAULT 'tunai' CHECK (metode_pembayaran = 'tunai'),
  uang_diterima BIGINT CHECK (uang_diterima IS NULL OR uang_diterima >= 0),
  dibuat_oleh  INT REFERENCES pengguna(id)
);

CREATE TABLE log_aktivitas (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  waktu    TIMESTAMPTZ NOT NULL DEFAULT now(),
  pengguna TEXT NOT NULL,
  aksi     TEXT NOT NULL,
  detail   TEXT NOT NULL DEFAULT ''
);

CREATE INDEX transaksi_waktu_idx ON transaksi (waktu DESC);
CREATE INDEX stok_status_idx ON stok (status);
CREATE INDEX log_waktu_idx ON log_aktivitas (waktu DESC);