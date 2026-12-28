import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';

export function Tutorial() {
  return (
    <>
      <KepalaHalaman judul="Tutorial" atas="Cara pakai" />
      <BelumDibuat milestone={8} />
    </>
  );
}
