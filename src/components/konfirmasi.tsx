import { useSyncExternalStore } from 'react';
import { Modal } from '@/components/modal';
import { buatGudang } from '@/lib/gudang';

interface PilihanKonfirmasi {
  judul: string;
  pesan: string;
  labelYa?: string;
  bahaya?: boolean;
}

interface Permintaan extends PilihanKonfirmasi {
  jawab: (setuju: boolean) => void;
}

const gudang = buatGudang<Permintaan | null>(null);

/** Bertanya lewat modal. Contoh: `if (await konfirmasi({ judul: 'Keluar?', pesan: '...' })) keluar();` */
export function konfirmasi(pilihan: PilihanKonfirmasi): Promise<boolean> {
  gudang.baca()?.jawab(false);
  return new Promise((jawab) => gudang.ubah(() => ({ ...pilihan, jawab })));
}

function selesai(setuju: boolean) {
  // Promise hanya menerima jawaban pertama, jadi aman bila modal menutup sesudah "Ya".
  gudang.baca()?.jawab(setuju);
  gudang.ubah(() => null);
}

/** Dipasang sekali di main.tsx. */
export function WadahKonfirmasi() {
  const permintaan = useSyncExternalStore(gudang.langganan, gudang.baca);
  if (!permintaan) return null;
  return (
    <Modal
      buka
      onTutup={() => selesai(false)}
      judul={permintaan.judul}
      labelKirim={permintaan.labelYa ?? 'Ya, lanjutkan'}
      bahaya={permintaan.bahaya ?? true}
      onKirim={() => selesai(true)}
    >
      <p className="mb-3 text-muted-foreground">{permintaan.pesan}</p>
    </Modal>
  );
}
