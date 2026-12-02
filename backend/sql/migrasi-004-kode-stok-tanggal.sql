-- Migrasi 004: kode stok memuat tanggal masuk (WIB). Contoh: CA-20261122-0011
-- Hanya berlaku untuk stok baru. Kode yang sudah ada tidak diubah, karena sudah dirujuk
-- oleh transaksi, log, dan riwayat cek fisik.
CREATE OR REPLACE FUNCTION kode_stok_baru() RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
  n bigint := nextval('stok_kode_seq');
BEGIN
  RETURN 'CA-' || to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD') || '-' ||
         CASE WHEN n < 10000 THEN lpad(n::text, 4, '0') ELSE n::text END;
END;
$$;

ALTER TABLE stok ALTER COLUMN kode SET DEFAULT kode_stok_baru();