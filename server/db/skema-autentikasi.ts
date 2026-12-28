// Tabel milik Better Auth. Nama dan isinya mengikuti pustakanya, jangan diubah untuk keperluan lain.
// Kesesuaiannya dengan versi yang terpasang diperiksa tests/integrasi/autentikasi.test.ts.
import { bigint, boolean, index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

const waktu = (nama: string) => timestamp(nama, { withTimezone: true });
const dibuat = () => waktu('created_at').notNull().defaultNow();
const diubah = () => waktu('updated_at').notNull().defaultNow();

export const user = pgTable('user', {
  id: text().primaryKey(),
  name: text().notNull(),
  /** Diisi alamat internal yang tidak ditampilkan, karena Better Auth mewajibkannya. */
  email: text().notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text(),
  createdAt: dibuat(),
  updatedAt: diubah(),
  username: text().unique(),
  displayUsername: text('display_username'),
});

const milikPengguna = () => text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' });

export const session = pgTable('session', {
  id: text().primaryKey(),
  expiresAt: waktu('expires_at').notNull(),
  token: text().notNull().unique(),
  createdAt: dibuat(),
  updatedAt: diubah(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: milikPengguna(),
}, (t) => [index('idx_session_user').on(t.userId)]);

export const account = pgTable('account', {
  id: text().primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: milikPengguna(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: waktu('access_token_expires_at'),
  refreshTokenExpiresAt: waktu('refresh_token_expires_at'),
  scope: text(),
  /** Hasil hash scrypt, bukan kata sandi asli. */
  password: text(),
  createdAt: dibuat(),
  updatedAt: diubah(),
}, (t) => [index('idx_account_user').on(t.userId)]);

export const verification = pgTable('verification', {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: waktu('expires_at').notNull(),
  createdAt: dibuat(),
  updatedAt: diubah(),
}, (t) => [index('idx_verification_identifier').on(t.identifier)]);

/** Penghitung percobaan masuk. Disimpan di database karena memori fungsi Vercel tidak menetap. */
export const rateLimit = pgTable('rate_limit', {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
});
