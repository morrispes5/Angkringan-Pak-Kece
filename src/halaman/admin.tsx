import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';

export function Admin() {
  return (
    <>
      <KepalaHalaman judul="Admin" />
      <BelumDibuat milestone={4} />
    </>
  );
}
