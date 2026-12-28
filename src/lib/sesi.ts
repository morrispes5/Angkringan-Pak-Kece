// Siapa yang sedang masuk, cabang apa saja yang ada, dan cabang mana yang dipakai.
// Yang disimpan di perangkat hanya cookie sesi (tidak terbaca JavaScript) dan kode cabang terakhir.
import { createContext, useContext, useSyncExternalStore } from 'react';
import { redirect, type LoaderFunctionArgs } from 'react-router';
import { toast } from '@/components/toast';
import { api, cabangTersimpan, pesanGalat } from '@/lib/api';
import { GalatApi } from '@/lib/galat-api';
import { buatGudang } from '@/lib/gudang';
import { tandaiIsian } from '@/lib/isian-tertunda';
import type { Admin, Cabang } from '../../shared/kontrak/jawaban';

export interface Sesi {
  admin: Admin;
  daftarCabang: Cabang[];
  /** null hanya bila belum ada cabang sama sekali. */
  cabang: Cabang | null;
}

const gudang = buatGudang<Sesi | null>(null);

/** Diingat selama aplikasi terbuka, untuk halaman masuk. */
const masukNanti = { sudahPastiKeluar: false, tujuan: '/beranda', pesan: '' };

/** Hanya untuk Kerangka. Halaman memakai useSesi. */
export const useSesiMentah = () => useSyncExternalStore(gudang.langganan, gudang.baca);

export const KonteksSesi = createContext<Sesi | null>(null);

export function useSesi(): Sesi {
  const sesi = useContext(KonteksSesi);
  if (!sesi) throw new Error('useSesi hanya bisa dipakai di dalam Kerangka.');
  return sesi;
}

function susunSesi(admin: Admin, daftarCabang: Cabang[]): Sesi {
  const tersimpan = cabangTersimpan.baca();
  const cabang = daftarCabang.find((c) => c.kodeCabang === tersimpan) ?? daftarCabang[0] ?? null;
  cabangTersimpan.simpan(cabang?.kodeCabang);
  return { admin, daftarCabang, cabang };
}

async function muatSesi(): Promise<void> {
  const [admin, daftarCabang] = await Promise.all([
    api.get<Admin>('/api/saya', { biarkan401: true }),
    api.get<Cabang[]>('/api/cabang', { biarkan401: true }),
  ]);
  gudang.ubah(() => susunSesi(admin, daftarCabang));
}

/** Penjaga semua halaman selain /masuk. */
export async function wajibMasuk({ request }: LoaderFunctionArgs) {
  if (gudang.baca()) return null;
  try {
    await muatSesi();
    return null;
  } catch (galat) {
    const { pathname, search } = new URL(request.url);
    // Server yang tidak bisa dihubungi perlu diberitahukan. Belum masuk adalah hal biasa.
    const belumMasuk = galat instanceof GalatApi && galat.status === 401;
    catatKeluar(pathname + search, belumMasuk ? '' : pesanGalat(galat));
    throw redirect('/masuk');
  }
}

/** Halaman masuk tidak ditampilkan kepada yang sesinya masih berlaku. */
export async function sudahMasuk() {
  if (!gudang.baca() && !masukNanti.sudahPastiKeluar) await muatSesi().catch(() => undefined);
  if (gudang.baca()) throw redirect(masukNanti.tujuan);
  return masukNanti.pesan;
}

function catatKeluar(tujuan: string, pesan: string) {
  Object.assign(masukNanti, { sudahPastiKeluar: true, tujuan, pesan });
}

/** Mengembalikan alamat yang perlu dibuka setelah berhasil masuk. */
export async function masuk(username: string, password: string): Promise<string> {
  const admin = await api.post<Admin>('/api/auth/sign-in/username', { username, password }, { biarkan401: true });
  toast(`Selamat datang, ${admin.namaLengkap}!`);
  const daftarCabang = await api.get<Cabang[]>('/api/cabang').catch((galat) => {
    toast(pesanGalat(galat), 'error');
    return [];
  });
  gudang.ubah(() => susunSesi(admin, daftarCabang));
  return masukNanti.tujuan;
}

/** `alamat` adalah halaman yang sedang dibuka, untuk dibuka lagi setelah masuk. */
export async function keluar(alamat: string): Promise<void> {
  // Tetap keluar walau server tidak menjawab.
  await api.post('/api/auth/sign-out', {}, { biarkan401: true }).catch(() => undefined);
  akhiriSesi(alamat, '');
}

/** Mengembalikan false bila memang belum masuk. */
export function akhiriSesi(alamat: string, pesan: string): boolean {
  if (!gudang.baca()) return false;
  catatKeluar(alamat, pesan);
  // Tanpa ini, penjaga isian akan menahan perpindahan ke halaman masuk.
  tandaiIsian(false);
  gudang.ubah(() => null);
  return true;
}

export function perbaruiAdmin(admin: Admin) {
  gudang.ubah((sesi) => sesi && { ...sesi, admin });
}

export function pakaiCabang(kodeCabang: string) {
  gudang.ubah((sesi) => {
    const cabang = sesi?.daftarCabang.find((c) => c.kodeCabang === kodeCabang);
    if (!sesi || !cabang) return sesi;
    cabangTersimpan.simpan(kodeCabang);
    toast(`Sekarang di ${cabang.namaCabang}.`, 'info', { judul: 'Ganti cabang' });
    return { ...sesi, cabang };
  });
}

/** Dipanggil setelah cabang ditambah, diubah, atau dihapus. */
export async function muatUlangCabang(): Promise<void> {
  const daftarCabang = await api.get<Cabang[]>('/api/cabang');
  gudang.ubah((sesi) => sesi && susunSesi(sesi.admin, daftarCabang));
}
