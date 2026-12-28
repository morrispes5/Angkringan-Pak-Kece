import { useCallback, useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { IkonCek, IkonInfo, IkonPeringatan } from '@/components/ikon';
import { cn } from '@/lib/cn';
import { buatGudang } from '@/lib/gudang';

const JENIS = {
  success: { Ikon: IkonCek, judul: 'Berhasil' },
  error: { Ikon: IkonPeringatan, judul: 'Gagal' },
  warning: { Ikon: IkonPeringatan, judul: 'Perhatian' },
  info: { Ikon: IkonInfo, judul: 'Info' },
};

type JenisToast = keyof typeof JENIS;

interface IsiToast {
  id: number;
  jenis: JenisToast;
  judul: string;
  pesan: string;
  durasi: number;
}

const gudang = buatGudang<IsiToast[]>([]);
let nomor = 0;

/** Pemberitahuan di pojok kanan bawah. Contoh: `toast('Catatan disimpan.')` atau `toast(pesan, 'error')`. */
export function toast(pesan: string, jenis: JenisToast = 'success', { judul = JENIS[jenis].judul, durasi = 4200 } = {}) {
  nomor += 1;
  const baru = { id: nomor, jenis, judul, pesan, durasi };
  gudang.ubah((lama) => [...lama, baru]);
}

/** Dipasang sekali di main.tsx. */
export function WadahToast() {
  const daftar = useSyncExternalStore(gudang.langganan, gudang.baca);
  return (
    <div className="toasts" aria-live="polite">
      {daftar.map((isi) => (
        <SatuToast key={isi.id} {...isi} />
      ))}
    </div>
  );
}

const LAMA_KELUAR = 220;

function SatuToast({ id, jenis, judul, pesan, durasi }: IsiToast) {
  const [keluar, setKeluar] = useState(false);
  const tutup = useCallback(() => setKeluar(true), []);

  useEffect(() => {
    const waktu = setTimeout(tutup, durasi);
    return () => clearTimeout(waktu);
  }, [tutup, durasi]);

  useEffect(() => {
    if (!keluar) return;
    const waktu = setTimeout(() => gudang.ubah((lama) => lama.filter((t) => t.id !== id)), LAMA_KELUAR);
    return () => clearTimeout(waktu);
  }, [keluar, id]);

  const { Ikon } = JENIS[jenis];
  return (
    <div
      className={cn('toast', `toast-${jenis}`, keluar && 'leaving')}
      role={jenis === 'error' ? 'alert' : 'status'}
      style={{ '--toast-ms': `${durasi}ms` } as CSSProperties}
    >
      <span className="toast-icon">
        <Ikon />
      </span>
      <div className="toast-text">
        <strong>{judul}</strong>
        <span>{pesan}</span>
      </div>
      <button type="button" className="toast-close" aria-label="Tutup notifikasi" onClick={tutup}>
        ×
      </button>
      <span className="toast-bar" />
    </div>
  );
}
