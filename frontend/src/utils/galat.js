// Error per kolom yang punya tempat tampil -> di bawah kolom.
// Sisanya digabung ke satu pesan umum di atas form.
export function galatForm(err, kolomTampil) {
  if (err?.kolom) {
    const tampil = {}
    const lain = []
    for (const [kunci, pesan] of Object.entries(err.kolom)) {
      if (kolomTampil.includes(kunci)) tampil[kunci] = pesan
      else lain.push(pesan)
    }
    return lain.length ? { ...tampil, umum: lain.join(' ') } : tampil
  }
  return { umum: err?.message ?? 'Terjadi kesalahan.' }
}