import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';

export function Menu() {
  return (
    <>
      <KepalaHalaman judul="Menu" />
      <BelumDibuat milestone={5} />
    </>
  );
}
