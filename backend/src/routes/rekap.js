import { Router } from 'express'
import { query } from '../db.js'
import { wajibLogin } from '../middleware/auth.js'
import { ErrorHttp } from '../utils/errors.js'
import { petaTransaksi } from '../utils/mapper.js'
import { tanggalValid } from '../utils/tanggal.js'

export const rutRekap = Router()
rutRekap.use(wajibLogin)

const bulat2 = (n) => Math.round(n * 100) / 100

const SQL_EFEK_TUNAI = `CASE WHEN jenis IN ('penjualan','kas_masuk') THEN total ELSE -total END`

const ringkas = (rows) => {
  const h = { item: 0, gram: 0, baru: { item: 0, gram: 0 }, lama: { item: 0, gram: 0 } }
  for (const r of rows) {
    h.item += r.item
    h.gram += r.gram
    h[r.kategori] = { item: r.item, gram: bulat2(r.gram) }
  }
  h.gram = bulat2(h.gram)
  return h
}

// Stok yang ada pada satu saat: sudah masuk dan belum keluar.
// stok_awal = barang yang sudah ada sebelum aplikasi dipakai.
const SQL_STOK_PADA = `
  SELECT kategori, count(*)::int AS item, COALESCE(sum(berat), 0) AS gram
    FROM stok
   WHERE (stok_awal OR waktu_masuk < $1)
     AND (waktu_keluar IS NULL OR waktu_keluar >= $1)
   GROUP BY kategori`

const SQL_STOK_MASUK = `
  SELECT kategori, count(*)::int AS item, COALESCE(sum(berat), 0) AS gram
    FROM stok
   WHERE NOT stok_awal AND waktu_masuk >= $1 AND waktu_masuk < $2
   GROUP BY kategori`

const SQL_STOK_KELUAR = `
  SELECT kategori, count(*)::int AS item, COALESCE(sum(berat), 0) AS gram
    FROM stok
   WHERE waktu_keluar >= $1 AND waktu_keluar < $2
   GROUP BY kategori`

// ---------- Rekap satu hari ----------
rutRekap.get('/', async (req, res) => {
  let tanggal = typeof req.query.tanggal === 'string' ? req.query.tanggal : undefined
  if (tanggal === undefined) {
    tanggal = (await query(`SELECT (now() AT TIME ZONE 'Asia/Jakarta')::date::text AS t`)).rows[0].t
  } else if (!tanggalValid(tanggal)) {
    throw new ErrorHttp(400, 'Format tanggal harus YYYY-MM-DD.')
  }

  // Batas hari menurut WIB: [mulai, akhir)
  const { mulai, akhir } = (
    await query(
      `SELECT ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta') AS mulai,
              (($1::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta') AS akhir`,
      [tanggal],
    )
  ).rows[0]

  const [set, sebelum, perJenis, daftar, awal, masukStok, keluarStok, akhirStok] = await Promise.all([
    query('SELECT saldo_awal FROM pengaturan WHERE id = 1'),
    query(
      `SELECT COALESCE(SUM(${SQL_EFEK_TUNAI}), 0) AS efek
         FROM transaksi WHERE waktu < $1`,
      [mulai],
    ),
    query(
      `SELECT jenis, count(*)::int AS jumlah, COALESCE(sum(total), 0) AS total, COALESCE(sum(berat), 0) AS gram
         FROM transaksi WHERE waktu >= $1 AND waktu < $2 GROUP BY jenis`,
      [mulai, akhir],
    ),
    query('SELECT * FROM transaksi WHERE waktu >= $1 AND waktu < $2 ORDER BY waktu DESC, id', [mulai, akhir]),
    query(SQL_STOK_PADA, [mulai]),
    query(SQL_STOK_MASUK, [mulai, akhir]),
    query(SQL_STOK_KELUAR, [mulai, akhir]),
    query(SQL_STOK_PADA, [akhir]),
  ])

  const agg = (jenis) => {
    const r = perJenis.rows.find((x) => x.jenis === jenis)
    return { jumlah: r?.jumlah ?? 0, total: r?.total ?? 0, gram: bulat2(r?.gram ?? 0) }
  }
  const penjualan = agg('penjualan')
  const buyback = agg('buyback')
  const kasMasuk = agg('kas_masuk')
  const kasKeluar = agg('kas_keluar')

  const masuk = penjualan.total + kasMasuk.total
  const keluar = buyback.total + kasKeluar.total
  const saldoAwal = set.rows[0].saldo_awal + sebelum.rows[0].efek

  res.json({
    tanggal,
    transaksi: daftar.rows.map(petaTransaksi),
    saldoAwal,
    saldoAkhir: saldoAwal + masuk - keluar,
    masuk,
    keluar,
    penjualan,
    buyback,
    kasMasuk,
    kasKeluar,
    stok: {
      awal: ringkas(awal.rows),
      masuk: ringkas(masukStok.rows),
      keluar: ringkas(keluarStok.rows),
      akhir: ringkas(akhirStok.rows),
    },
  })
})

// ---------- Arus kas N hari terakhir (untuk grafik) ----------
rutRekap.get('/arus-kas', async (req, res) => {
  const hari = Number.parseInt(String(req.query.hari ?? '14'), 10)
  if (!Number.isInteger(hari) || hari < 1 || hari > 90) {
    throw new ErrorHttp(400, 'Jumlah hari harus antara 1 dan 90.')
  }

  const { rows } = await query(
    `WITH hari AS (
       SELECT d::date AS tgl
         FROM generate_series(
                ((now() AT TIME ZONE 'Asia/Jakarta')::date - ($1::int - 1))::timestamp,
                (now() AT TIME ZONE 'Asia/Jakarta')::date::timestamp,
                interval '1 day') d
     )
     SELECT to_char(h.tgl, 'YYYY-MM-DD') AS tanggal,
            COALESCE(SUM(t.total) FILTER (WHERE t.jenis IN ('penjualan','kas_masuk') ), 0) AS masuk,
            COALESCE(SUM(t.total) FILTER (WHERE t.jenis IN ('buyback','kas_keluar') ), 0) AS keluar
       FROM hari h
       LEFT JOIN transaksi t ON (t.waktu AT TIME ZONE 'Asia/Jakarta')::date = h.tgl
      GROUP BY h.tgl
      ORDER BY h.tgl`,
    [hari],
  )

  res.json(rows.map((r) => ({ ...r, bersih: r.masuk - r.keluar })))
})