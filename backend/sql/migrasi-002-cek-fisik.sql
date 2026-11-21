-- Migrasi 002: hasil cek fisik harian (kas dan stok)
CREATE TABLE IF NOT EXISTS cek_fisik (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  waktu            TIMESTAMPTZ NOT NULL DEFAULT now(),
  dibuat_oleh      INT,
  nama_pembuat     TEXT NOT NULL,
  kas_sistem       BIGINT NOT NULL,
  kas_fisik        BIGINT NOT NULL CHECK (kas_fisik >= 0),
  selisih_kas      BIGINT NOT NULL,
  stok_sistem_item INT NOT NULL,
  stok_sistem_gram NUMERIC(10,2) NOT NULL,
  stok_fisik_item  INT NOT NULL,
  stok_fisik_gram  NUMERIC(10,2) NOT NULL,
  hilang           JSONB NOT NULL DEFAULT '[]',
  catatan          TEXT
);

CREATE INDEX IF NOT EXISTS cek_fisik_waktu_idx ON cek_fisik (waktu DESC);