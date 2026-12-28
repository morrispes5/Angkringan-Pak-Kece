import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { CABANG_SEMENTARA } from '@/lib/data-sementara';

export function Analisis() {
  return (
    <>
      <KepalaHalaman judul="Analisis Untung" atas={CABANG_SEMENTARA.namaCabang} />
      <BelumDibuat milestone={8} />
    </>
  );
}
