/** Alamat database untuk skrip. Alamat langsung (tanpa pooler) didahulukan karena migrasi memerlukannya. */
export function alamatDatabase(): string {
  const alamat = process.env.DATABASE_URL_MIGRASI || process.env.DATABASE_URL;
  if (!alamat) throw new Error('Isi DATABASE_URL_MIGRASI atau DATABASE_URL lebih dulu.');
  return alamat;
}

/** Server dan nama database tanpa pengguna dan kata sandi, aman untuk dicetak. */
export function namaDatabase(alamat: string): string {
  const { host, pathname } = new URL(alamat);
  return `${host}${pathname}`;
}
