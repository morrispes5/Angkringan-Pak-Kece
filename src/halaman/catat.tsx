import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { useSesi } from '@/lib/sesi';

export function Catat() {
  const { cabang } = useSesi();
  return (
    <>
      <KepalaHalaman judul="Catat Harian" atas={cabang?.namaCabang} />
      <BelumDibuat milestone={6} />
    </>
  );
}
