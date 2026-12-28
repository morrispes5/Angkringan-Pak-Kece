// Isian masuk dan akun admin.
import { z } from 'zod';
import { SANDI_TERPENDEK } from './batas.js';
import { isian, teksWajib } from './dasar.js';

const PESAN_SANDI_PANJANG = 'Password maksimal 100 karakter';

const username = teksWajib('Username wajib diisi', 30, 'Username 3 sampai 30 karakter')
  .min(3, 'Username 3 sampai 30 karakter')
  .regex(/^[A-Za-z0-9._]+$/, 'Username hanya boleh huruf, angka, titik, dan garis bawah')
  .toLowerCase();
const namaLengkap = teksWajib('Nama lengkap wajib diisi', 100, 'Nama lengkap maksimal 100 karakter');
const password = z.string('Format password tidak valid').max(100, PESAN_SANDI_PANJANG)
  .nullish().transform((sandi) => sandi ?? '');

export const skemaMasuk = isian({
  username: teksWajib('Username wajib diisi', 30, 'Username maksimal 30 karakter'),
  password: z.string('Password wajib diisi').min(1, 'Password wajib diisi').max(100, PESAN_SANDI_PANJANG),
});

export const skemaAdmin = isian({ username, namaLengkap, password })
  .refine((akun) => akun.password.length >= SANDI_TERPENDEK, `Password minimal ${SANDI_TERPENDEK} karakter.`);

/** Username tidak bisa diubah. Password kosong berarti password lama tetap dipakai. */
export const skemaUbahAdmin = isian({ namaLengkap, password })
  .refine(
    (akun) => akun.password === '' || akun.password.length >= SANDI_TERPENDEK,
    `Password baru minimal ${SANDI_TERPENDEK} karakter.`,
  );

export type IsianMasuk = z.output<typeof skemaMasuk>;
export type IsianAdmin = z.output<typeof skemaAdmin>;
export type IsianUbahAdmin = z.output<typeof skemaUbahAdmin>;
