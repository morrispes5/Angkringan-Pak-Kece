import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';

export function Kategori() {
  return (
    <>
      <KepalaHalaman judul="Kategori" />
      <BelumDibuat milestone={5} />
    </>
  );
}
