// Menandai bahwa ada isian yang belum disimpan, supaya tidak terbuang tanpa ditanya dulu.
import { konfirmasi } from '@/components/konfirmasi';

let ada = false;

export const TANYA_BUANG = {
  judul: 'Isian belum disimpan',
  pesan: 'Kalau dilanjutkan, yang baru diisi akan hilang.',
  labelYa: 'Buang isian',
};

export function tandaiIsian(tertunda: boolean) {
  ada = tertunda;
}

export const adaIsianTertunda = () => ada;

/** Untuk tindakan yang mengganti isi layar tanpa berpindah halaman, misalnya mengganti cabang. */
export async function bolehTinggalkan(): Promise<boolean> {
  return !ada || await konfirmasi(TANYA_BUANG);
}
