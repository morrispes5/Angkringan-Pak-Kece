/** Kesalahan dari server: pesan umum, dan pesan per kolom isian bila ada. */
export class GalatApi extends Error {
  readonly status: number;
  readonly kesalahan: Record<string, string>;

  constructor(status: number, pesan: string, kesalahan: Record<string, string> = {}) {
    super(pesan);
    this.name = 'GalatApi';
    this.status = status;
    this.kesalahan = kesalahan;
  }
}
