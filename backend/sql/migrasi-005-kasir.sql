-- Migrasi 005: foto stok dan pembayaran kasir. Aman diulang, tidak menghapus data.
ALTER TABLE stok ADD COLUMN IF NOT EXISTS foto_nama TEXT;
ALTER TABLE transaksi ADD COLUMN IF NOT EXISTS metode_pembayaran TEXT NOT NULL DEFAULT 'tunai';
ALTER TABLE transaksi ADD COLUMN IF NOT EXISTS uang_diterima BIGINT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transaksi_metode_pembayaran_check') THEN
    ALTER TABLE transaksi ADD CONSTRAINT transaksi_metode_pembayaran_check
      CHECK (metode_pembayaran IN ('tunai', 'qris', 'kartu'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transaksi_uang_diterima_check') THEN
    ALTER TABLE transaksi ADD CONSTRAINT transaksi_uang_diterima_check
      CHECK (uang_diterima IS NULL OR uang_diterima >= 0);
  END IF;
END
$$;
