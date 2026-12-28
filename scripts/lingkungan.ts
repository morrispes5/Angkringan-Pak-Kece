/** Alamat database untuk skrip. Alamat langsung (tanpa pooler) didahulukan karena migrasi memerlukannya. */
export function alamatDatabase(): string {
  const alamat = process.env.DATABASE_URL_MIGRASI || process.env.DATABASE_URL;
  if (!alamat) throw new Error('Isi DATABASE_URL_MIGRASI atau DATABASE_URL lebih dulu.');
  return alamat;
}

/** Nama database untuk dicetak. Alamat servernya tidak ditulis karena log GitHub Actions bisa dibaca umum. */
export function namaDatabase(alamat: string): string {
  const { hostname, pathname } = new URL(alamat);
  const lokal = ['localhost', '127.0.0.1'].includes(hostname);
  return `${pathname.slice(1)} (${lokal ? 'di komputer ini' : 'di server lain'})`;
}
