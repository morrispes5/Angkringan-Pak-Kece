import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { useSesi } from '@/lib/sesi';

export function Analisis() {
  const { cabang } = useSesi();
  return (
    <>
      <KepalaHalaman judul="Analisis Untung" atas={cabang?.namaCabang} />
      <BelumDibuat milestone={8} />
    </>
  );
}
