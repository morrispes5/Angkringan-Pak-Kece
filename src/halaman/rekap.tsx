import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { useSesi } from '@/lib/sesi';

export function Rekap() {
  const { cabang } = useSesi();
  return (
    <>
      <KepalaHalaman judul="Rekap Untung" atas={cabang?.namaCabang} />
      <BelumDibuat milestone={7} />
    </>
  );
}
