// Pembungkus fetch: JSON otomatis, cabang aktif di setiap permintaan, dan penanganan sesi yang berakhir.
import { GalatApi } from '@/lib/galat-api';
import type { JawabanKesalahan } from '../../shared/kontrak/dasar';

const KUNCI_CABANG = 'pakkece.cabang';
/** Sedikit lebih lama dari batas fungsi di Vercel (30 detik). Lewat dari ini jaringan dianggap putus. */
const BATAS_TUNGGU = 35_000;

let cabangDipakai = localStorage.getItem(KUNCI_CABANG) ?? '';

/**
 * Cabang yang sedang dipakai tab ini. localStorage hanya untuk mengingatnya saat aplikasi dibuka lagi,
 * supaya mengganti cabang di satu tab tidak membelokkan simpanan dari tab lain.
 */
export const cabangTersimpan = {
  baca: () => cabangDipakai,
  simpan(kodeCabang: string | undefined) {
    cabangDipakai = kodeCabang ?? '';
    if (kodeCabang) localStorage.setItem(KUNCI_CABANG, kodeCabang);
    else localStorage.removeItem(KUNCI_CABANG);
  },
};

let saatSesiHabis: (pesan: string) => void = () => undefined;

/** Dipasang sekali di main.tsx. */
export function aturSaatSesiHabis(penangan: typeof saatSesiHabis) {
  saatSesiHabis = penangan;
}

interface Pilihan {
  /** Status 401 cukup dilempar sebagai galat, misalnya saat memeriksa sesi pertama kali. */
  biarkan401?: boolean;
}

/** Mengirim permintaan dan mengembalikan jawaban yang berhasil. Selain itu melempar GalatApi. */
async function kirim(metode: string, alamat: string, isi?: unknown, { biarkan401 = false }: Pilihan = {}): Promise<Response> {
  const headers = new Headers({ Accept: 'application/json' });
  const cabang = cabangTersimpan.baca();
  if (cabang) headers.set('X-Cabang', cabang);
  if (isi !== undefined) headers.set('Content-Type', 'application/json');

  let jawaban: Response;
  try {
    jawaban = await fetch(alamat, {
      method: metode,
      headers,
      body: isi === undefined ? undefined : JSON.stringify(isi),
      signal: AbortSignal.timeout(BATAS_TUNGGU),
    });
  } catch {
    throw new GalatApi(0, 'Tidak bisa terhubung ke server. Pastikan aplikasi sedang berjalan.');
  }
  if (jawaban.ok) return jawaban;

  const hasil: unknown = await jawaban.json().catch(() => null);
  const { pesan = `Terjadi kesalahan (HTTP ${jawaban.status}).`, kesalahan } = (hasil ?? {}) as Partial<JawabanKesalahan>;
  if (jawaban.status === 401 && !biarkan401) saatSesiHabis(pesan);
  throw new GalatApi(jawaban.status, pesan, kesalahan);
}

async function minta<T>(...permintaan: Parameters<typeof kirim>): Promise<T> {
  const jawaban = await kirim(...permintaan);
  return (jawaban.status === 204 ? undefined : await jawaban.json().catch(() => null)) as T;
}

/** Mengunduh berkas lalu menyimpannya lewat peramban. Mengembalikan nama berkasnya. */
async function unduh(alamat: string): Promise<string> {
  const jawaban = await kirim('GET', alamat);
  const nama = /filename="([^"]+)"/.exec(jawaban.headers.get('content-disposition') ?? '')?.[1] ?? 'rekap.csv';
  const tautan = document.createElement('a');
  tautan.href = URL.createObjectURL(await jawaban.blob());
  tautan.download = nama;
  document.body.append(tautan);
  tautan.click();
  tautan.remove();
  setTimeout(() => URL.revokeObjectURL(tautan.href), 1000);
  return nama;
}

export const api = {
  get: <T>(alamat: string, pilihan?: Pilihan) => minta<T>('GET', alamat, undefined, pilihan),
  post: <T>(alamat: string, isi: unknown, pilihan?: Pilihan) => minta<T>('POST', alamat, isi, pilihan),
  put: <T>(alamat: string, isi: unknown) => minta<T>('PUT', alamat, isi),
  hapus: (alamat: string) => minta<undefined>('DELETE', alamat),
  unduh,
};

/** Pesan yang bisa ditampilkan dari galat apa pun. */
export function pesanGalat(galat: unknown): string {
  if (galat instanceof GalatApi) return galat.message;
  console.error(galat);
  return 'Terjadi kesalahan.';
}
