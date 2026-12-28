import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { CABANG_SEMENTARA } from '@/lib/data-sementara';

export function Catat() {
  return (
    <>
      <KepalaHalaman judul="Catat Harian" atas={CABANG_SEMENTARA.namaCabang} />
      <BelumDibuat milestone={6} />
    </>
  );
}
