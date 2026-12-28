// Dipakai playwright.config.ts, persiapan, dan tes yang perlu masuk sendiri.
export const PORT = 5199;
export const ALAMAT = `http://localhost:${PORT}`;

/** Isinya dihapus setiap kali tes layar dijalankan. */
export const DATABASE_LAYAR =
  process.env.DATABASE_URL_LAYAR ?? 'postgres://angkringan:angkringan@127.0.0.1:5432/angkringan_layar_uji';

/** Kata sandi akun demo di database tes layar. */
export const SANDI_LAYAR = 'sandi-layar-123';

export const KEADAAN_MASUK = 'test-results/masuk.json';
