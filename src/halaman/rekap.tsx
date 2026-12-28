import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { CABANG_SEMENTARA } from '@/lib/data-sementara';

export function Rekap() {
  return (
    <>
      <KepalaHalaman judul="Rekap Untung" atas={CABANG_SEMENTARA.namaCabang} />
      <BelumDibuat milestone={7} />
    </>
  );
}
