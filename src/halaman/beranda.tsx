import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { ADMIN_SEMENTARA, CABANG_SEMENTARA } from '@/lib/data-sementara';
import { hariIni, salam, tanggalHari } from '../../shared/domain/tanggal';

export function Beranda() {
  // Keterangan dalam kurung pada nama, misalnya "Budi (kasir)", tidak ikut disapa.
  const nama = ADMIN_SEMENTARA.namaLengkap.replace(/\s*\(.*?\)/g, '').trim();
  return (
    <>
      <KepalaHalaman judul={`${salam()}, ${nama}`} atas={`${tanggalHari(hariIni())} · ${CABANG_SEMENTARA.namaCabang}`} />
      <BelumDibuat milestone={7} />
    </>
  );
}
