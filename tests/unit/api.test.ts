import { afterEach, describe, expect, it, vi } from 'vitest';
import { buatApp } from '../../server/app';
import type { Autentikasi } from '../../server/autentikasi';
import type { Database } from '../../server/db/koneksi';
import { bacaLingkungan } from '../../server/lingkungan';

const PESAN_UMUM = { pesan: 'Terjadi kesalahan pada server. Silakan coba lagi.' };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('kesalahan tak terduga', () => {
  const denganGalat = (galat: Error) => {
    const autentikasi = { options: { baseURL: 'http://localhost' }, api: { getSession: () => Promise.reject(galat) } } as unknown as Autentikasi;
    return buatApp({ db: {} as Database, autentikasi }).request('/api/sehat');
  };

  it('menjawab 500 tanpa rincian internal', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const jawaban = await denganGalat(new Error('kata sandi database: rahasia'));
    expect(jawaban.status).toBe(500);
    expect(await jawaban.json()).toEqual(PESAN_UMUM);
    expect(log).toHaveBeenCalledOnce();
  });

  it('galat database dicatat tanpa nilai isiannya', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const galat = Object.assign(new Error('Failed query: select $1\nparams: isian-rahasia'), {
      query: 'select $1', params: ['isian-rahasia'], cause: new Error('connection refused'),
    });
    expect(await (await denganGalat(galat)).json()).toEqual(PESAN_UMUM);
    const tercatat = log.mock.calls.flat().join(' ');
    expect(tercatat).toContain('connection refused');
    expect(tercatat).not.toContain('isian-rahasia');
  });
});

describe('variabel lingkungan', () => {
  const LENGKAP = {
    DATABASE_URL: 'postgres://a:b@localhost/x', BETTER_AUTH_SECRET: 'x'.repeat(32), BETTER_AUTH_URL: 'https://contoh.vercel.app',
  };

  it('menerima yang lengkap', () => {
    expect(bacaLingkungan({ ...LENGKAP, LAIN: 'y' } as NodeJS.ProcessEnv)).toEqual(LENGKAP);
  });

  it.each([
    [{ DATABASE_URL: '' }, 'Variabel lingkungan belum diisi: DATABASE_URL.'],
    [{ BETTER_AUTH_SECRET: undefined, BETTER_AUTH_URL: undefined }, 'Variabel lingkungan belum diisi: BETTER_AUTH_SECRET, BETTER_AUTH_URL.'],
    [{ BETTER_AUTH_SECRET: 'pendek-sekali' }, 'BETTER_AUTH_SECRET minimal 32 karakter.'],
    [{ BETTER_AUTH_URL: 'contoh.vercel.app' }, 'BETTER_AUTH_URL harus berupa alamat lengkap, misalnya https://contoh.vercel.app.'],
  ])('menyebut nama yang salah tanpa nilainya: %o', (ubah, pesan) => {
    expect(() => bacaLingkungan({ ...LENGKAP, ...ubah } as NodeJS.ProcessEnv)).toThrow(new Error(pesan));
  });

  it('fungsi Vercel menjawab 500 dan mencatat nama variabel yang kurang', async () => {
    for (const nama of Object.keys(LENGKAP)) vi.stubEnv(nama, '');
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { default: fungsi } = await import('../../api/index');
    const jawaban = await fungsi.fetch(new Request('http://localhost/api/saya'));
    expect(jawaban.status).toBe(500);
    expect(await jawaban.json()).toEqual(PESAN_UMUM);
    expect(log).toHaveBeenCalledWith('Variabel lingkungan belum diisi: DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL.');
  });
});
