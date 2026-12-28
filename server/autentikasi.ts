import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { username } from 'better-auth/plugins/username';
import { SANDI_TERPENDEK } from '../shared/kontrak/batas.js';
import type { Database } from './db/koneksi.js';
import { account, rateLimit, session, user, verification } from './db/skema-autentikasi.js';

const SEHARI = 24 * 60 * 60;

interface PengaturanAutentikasi {
  /** Alamat aplikasi, misalnya https://contoh.vercel.app. Permintaan dari alamat lain ditolak. */
  alamat: string;
  rahasia: string;
}

/**
 * Better Auth dipakai untuk memeriksa kata sandi, menyimpan sesi, dan membatasi percobaan masuk.
 * Akun dibuat lewat layanan admin, bukan lewat pendaftaran bawaan.
 */
export function buatAutentikasi(db: Database, { alamat, rahasia }: PengaturanAutentikasi) {
  return betterAuth({
    baseURL: new URL(alamat).origin,
    basePath: '/api/auth',
    secret: rahasia,
    database: drizzleAdapter(db, { provider: 'pg', schema: { user, session, account, verification, rateLimit } }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: SANDI_TERPENDEK, maxPasswordLength: 100 },
    plugins: [username({ minUsernameLength: 3, maxUsernameLength: 30 })],
    // Setiap hari pertama kali aplikasi dibuka, masa berlakunya kembali menjadi 90 hari.
    // Sesi tidak disalin ke cookie supaya pencabutan langsung berlaku.
    session: { expiresIn: 90 * SEHARI, updateAge: SEHARI, cookieCache: { enabled: false } },
    // Alamat IP diambil dari x-forwarded-for. Vercel selalu menimpa header itu, jadi tidak bisa dipalsukan.
    rateLimit: { enabled: true, storage: 'database', customRules: { '/sign-in/username': { window: 60, max: 5 } } },
    logger: { level: 'error' },
    telemetry: { enabled: false },
  });
}

export type Autentikasi = ReturnType<typeof buatAutentikasi>;
