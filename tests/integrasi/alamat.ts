/**
 * Alamat database khusus tes. Isinya boleh dikosongkan kapan saja, jadi namanya harus berakhiran "_uji"
 * supaya tes tidak pernah berjalan di database demo atau produksi.
 */
export function alamatDatabaseUji(): string {
  const alamat = process.env.DATABASE_URL_UJI ?? 'postgres://angkringan:angkringan@127.0.0.1:5432/angkringan_uji';
  if (!new URL(alamat).pathname.endsWith('_uji')) {
    throw new Error('DATABASE_URL_UJI harus menunjuk ke database yang namanya berakhiran "_uji".');
  }
  return alamat;
}
