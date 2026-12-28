const WAJIB = ['DATABASE_URL', 'BETTER_AUTH_SECRET', 'BETTER_AUTH_URL'] as const;

/** Variabel yang diperlukan server. Pesan kesalahannya hanya menyebut nama, tidak pernah nilainya. */
export function bacaLingkungan(env: NodeJS.ProcessEnv): Record<(typeof WAJIB)[number], string> {
  const { DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL } = env;
  if (!DATABASE_URL || !BETTER_AUTH_SECRET || !BETTER_AUTH_URL) {
    throw new Error(`Variabel lingkungan belum diisi: ${WAJIB.filter((nama) => !env[nama]).join(', ')}.`);
  }
  if (BETTER_AUTH_SECRET.length < 32) throw new Error('BETTER_AUTH_SECRET minimal 32 karakter.');
  if (!URL.canParse(BETTER_AUTH_URL)) throw new Error('BETTER_AUTH_URL harus berupa alamat lengkap, misalnya https://contoh.vercel.app.');
  return { DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL };
}
