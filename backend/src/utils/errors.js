// Error yang sengaja dilempar untuk dijawab ke pengguna dengan status tertentu
export class ErrorHttp extends Error {
  constructor(status, pesan, kolom) {
    super(pesan)
    this.status = status
    this.kolom = kolom // opsional: { namaKolom: 'pesan error' }
  }
}