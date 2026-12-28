import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';

export function Cabang() {
  return (
    <>
      <KepalaHalaman judul="Cabang" />
      <BelumDibuat milestone={4} />
    </>
  );
}
