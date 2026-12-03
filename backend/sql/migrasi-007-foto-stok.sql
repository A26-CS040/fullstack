-- Foto display disimpan sebagai nama file lokal, bukan data gambar.
ALTER TABLE stok ADD COLUMN IF NOT EXISTS foto_nama TEXT;
