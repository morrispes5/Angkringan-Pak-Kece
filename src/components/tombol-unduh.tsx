import { useState } from 'react';
import { IkonLembar } from '@/components/ikon';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import { api, pesanGalat } from '@/lib/api';

/** Mengunduh berkas CSV dari API. Nama berkasnya ditentukan server. */
export function TombolUnduh({ alamat }: { alamat: string }) {
  const [menyiapkan, setMenyiapkan] = useState(false);

  async function unduh() {
    setMenyiapkan(true);
    try {
      toast(await api.unduh(alamat), 'success', { judul: 'CSV diunduh' });
    } catch (galat) {
      toast(pesanGalat(galat), 'error');
    } finally {
      setMenyiapkan(false);
    }
  }

  return (
    <Button variant="unduh" disabled={menyiapkan} onClick={unduh}>
      {menyiapkan ? 'Menyiapkan...' : (
        <>
          <IkonLembar />
          Unduh CSV
        </>
      )}
    </Button>
  );
}
