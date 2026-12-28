/** Penolakan yang pesannya boleh dibaca pengguna. Selain ini, pengguna hanya menerima pesan umum. */
export class GalatLayanan extends Error {
  readonly status: 400 | 401 | 404 | 409;

  constructor(status: GalatLayanan['status'], pesan: string) {
    super(pesan);
    this.name = 'GalatLayanan';
    this.status = status;
  }
}
