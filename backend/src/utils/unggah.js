import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { ErrorHttp } from './errors.js'

export const folderFoto = fileURLToPath(new URL('../../uploads/', import.meta.url))
const MAKS_FOTO = 2 * 1024 * 1024
const MAKS_FORM = MAKS_FOTO + 256 * 1024
const TIPE = {
  'image/jpeg': { ext: 'jpg', cocok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { ext: 'png', cocok: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  'image/webp': { ext: 'webp', cocok: (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' },
}

async function bacaMultipart(req) {
  const jenis = req.headers['content-type'] ?? ''
  const batas = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(jenis)?.slice(1).find(Boolean)
  if (!batas || Buffer.byteLength(batas) > 200) throw new ErrorHttp(400, 'Format multipart tidak valid.')

  const potongan = []
  let ukuran = 0
  for await (const bagian of req) {
    ukuran += bagian.length
    if (ukuran > MAKS_FORM) throw new ErrorHttp(413, 'Ukuran form atau foto melebihi batas.')
    potongan.push(bagian)
  }

  const isi = Buffer.concat(potongan)
  const pemisah = Buffer.from(`--${batas}`)
  const body = {}
  let foto = null
  let pos = isi.indexOf(pemisah)
  if (pos !== 0) throw new ErrorHttp(400, 'Format multipart tidak valid.')

  while (pos >= 0) {
    const mulai = pos + pemisah.length
    if (isi.subarray(mulai, mulai + 2).toString() === '--') return { body, foto }
    if (isi.subarray(mulai, mulai + 2).toString() !== '\r\n') break
    const akhirKepala = isi.indexOf('\r\n\r\n', mulai + 2)
    if (akhirKepala < 0) break
    const kepala = isi.subarray(mulai + 2, akhirKepala).toString('latin1')
    const disposisi = /content-disposition:\s*form-data;([^\r\n]+)/i.exec(kepala)?.[1] ?? ''
    const nama = /(?:^|;)\s*name="([^"]*)"/i.exec(disposisi)?.[1]
    const namaAsli = /(?:^|;)\s*filename="([^"]*)"/i.exec(disposisi)?.[1]
    const akhir = isi.indexOf(Buffer.from(`\r\n--${batas}`), akhirKepala + 4)
    if (!nama || akhir < 0) break
    const nilai = isi.subarray(akhirKepala + 4, akhir)

    if (namaAsli !== undefined) {
      if (nama !== 'foto' || foto || nilai.length === 0 || nilai.length > MAKS_FOTO) {
        throw new ErrorHttp(400, 'Foto harus berupa satu gambar JPEG, PNG, atau WebP maksimal 2 MB.')
      }
      const tipe = (/content-type:\s*([^\r\n;]+)/i.exec(kepala)?.[1] ?? '').trim().toLowerCase()
      const aturan = TIPE[tipe]
      const ekstensi = namaAsli.toLowerCase().match(/\.([^.]+)$/)?.[1]
      const ekstensiValid = tipe === 'image/jpeg' ? ['jpg', 'jpeg'] : [aturan?.ext]
      if (!aturan || !ekstensiValid.includes(ekstensi) || !aturan.cocok(nilai)) throw new ErrorHttp(400, 'Foto harus berupa gambar JPEG, PNG, atau WebP.')
      foto = { data: nilai, ext: aturan.ext }
    } else {
      body[nama] = nilai.toString('utf8')
    }
    pos = akhir + 2
  }
  throw new ErrorHttp(400, 'Format multipart tidak valid.')
}

export async function bacaForm(req) {
  if (!req.is('multipart/form-data')) return { body: req.body ?? {}, foto: null }
  return bacaMultipart(req)
}

export async function simpanFoto(foto) {
  if (!foto) return null
  await mkdir(folderFoto, { recursive: true })
  const nama = `${randomUUID()}.${foto.ext}`
  await writeFile(join(folderFoto, nama), foto.data, { flag: 'wx' })
  return nama
}

export async function hapusFoto(nama) {
  if (typeof nama !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(nama)) return
  try {
    await unlink(join(folderFoto, nama))
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Foto yatim gagal dihapus:', err.message)
  }
}
