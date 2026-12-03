-- Migrasi 006: seluruh transaksi baru hanya tunai. Data lama dipertahankan sebagai riwayat.
ALTER TABLE transaksi DROP CONSTRAINT IF EXISTS transaksi_metode_pembayaran_check;
ALTER TABLE transaksi ADD CONSTRAINT transaksi_metode_pembayaran_check CHECK (metode_pembayaran = 'tunai');
