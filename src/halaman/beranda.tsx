import { BelumDibuat } from '@/components/belum-dibuat';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { useSesi } from '@/lib/sesi';
import { hariIni, salam, tanggalHari } from '../../shared/domain/tanggal';

export function Beranda() {
  const { admin, cabang } = useSesi();
  // Keterangan dalam kurung pada nama, misalnya "Budi (kasir)", tidak ikut disapa.
  const nama = admin.namaLengkap.replace(/\s*\(.*?\)/g, '').trim();
  return (
    <>
      <KepalaHalaman judul={`${salam()}, ${nama}`} atas={`${tanggalHari(hariIni())} · ${cabang?.namaCabang ?? ''}`} />
      <BelumDibuat milestone={7} />
    </>
  );
}
