import { useCallback, useEffect, useState } from 'react';
import { api, pesanGalat } from '@/lib/api';

interface Keadaan<T> {
  alamat: string;
  data?: T;
  galat?: string;
}

/**
 * Mengambil data dari API saat halaman dibuka dan setiap kali alamatnya berubah.
 * Jawaban yang datang terlambat diabaikan. Saat dimuat ulang, data lama tetap tampil sampai yang baru datang.
 */
export function useData<T>(alamat: string) {
  const [keadaan, setKeadaan] = useState<Keadaan<T>>({ alamat });
  const [putaran, setPutaran] = useState(0);

  useEffect(() => {
    let basi = false;
    api.get<T>(alamat).then(
      (data) => !basi && setKeadaan({ alamat, data }),
      (galat) => !basi && setKeadaan({ alamat, galat: pesanGalat(galat) }),
    );
    return () => {
      basi = true;
    };
  }, [alamat, putaran]);

  const muatUlang = useCallback(() => setPutaran((n) => n + 1), []);
  /** Memakai data yang sudah diterima dari jawaban lain, misalnya setelah menyimpan. */
  const gantiData = useCallback((data: T) => setKeadaan({ alamat, data }), [alamat]);
  const { data, galat } = keadaan.alamat === alamat ? keadaan : { data: undefined, galat: undefined };
  return { data, galat, muatUlang, gantiData };
}
