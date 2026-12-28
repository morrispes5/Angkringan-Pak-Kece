import { afterEach, describe, expect, it, vi } from 'vitest';
import fungsiVercel from '../../api/index';
import { app } from '../../server/app';

// Rute khusus tes, didaftarkan sebelum permintaan pertama karena Hono mengunci daftar rutenya setelah itu.
app.get('/uji-galat', () => {
  throw new Error('kata sandi database: rahasia');
});

const minta = (jalur: string) => fungsiVercel.fetch(new Request(`http://localhost${jalur}`));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('API', () => {
  it('GET /api/sehat menjawab sehat', async () => {
    const jawaban = await minta('/api/sehat');
    expect(jawaban.status).toBe(200);
    expect(await jawaban.json()).toEqual({ status: 'sehat' });
  });

  it('alamat yang tidak ada menjawab 404 dalam bentuk { pesan }', async () => {
    const jawaban = await minta('/api/tidak-ada');
    expect(jawaban.status).toBe(404);
    expect(await jawaban.json()).toEqual({ pesan: 'Alamat yang diminta tidak ditemukan.' });
  });

  it('kesalahan tak terduga menjawab 500 tanpa rincian internal', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const jawaban = await minta('/api/uji-galat');
    expect(jawaban.status).toBe(500);
    expect(await jawaban.json()).toEqual({ pesan: 'Terjadi kesalahan pada server. Silakan coba lagi.' });
    expect(log).toHaveBeenCalledOnce();
  });
});
