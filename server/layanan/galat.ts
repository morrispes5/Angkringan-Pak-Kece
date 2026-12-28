import type { JawabanKesalahan } from '../../shared/kontrak/dasar.js';

/** Penolakan yang pesannya boleh dibaca pengguna. Selain ini, pengguna hanya menerima pesan umum. */
export class GalatLayanan extends Error {
  readonly status: 400 | 401 | 403 | 404 | 409 | 429;
  /** Pesan per kolom isian, bila ada. */
  readonly kesalahan: JawabanKesalahan['kesalahan'];

  constructor(status: GalatLayanan['status'], pesan: string, kesalahan?: JawabanKesalahan['kesalahan']) {
    super(pesan);
    this.name = 'GalatLayanan';
    this.status = status;
    this.kesalahan = kesalahan;
  }
}
