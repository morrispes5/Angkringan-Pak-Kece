import { useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { GagalMuat, Memuat } from '@/components/keadaan';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { Select } from '@/components/ui/input';
import { useData } from '@/lib/pakai-data';
import { useSesi } from '@/lib/sesi';
import { hariIni, tanggalSah } from '../../../shared/domain/tanggal';
import type { AnalisisTahun } from '../../../shared/kontrak/jawaban';
import { HasilBulan } from './bulan';
import { HasilTahun } from './tahun';

/** Pilihannya disimpan di alamat: `?bulan=2026-11` untuk satu bulan, atau `?tahun=2026` setelah mengganti tahun. */
export function Analisis() {
  const { cabang } = useSesi();
  const [alamat, setAlamat] = useSearchParams();
  const bulanIni = hariIni().slice(0, 7);
  const diminta = alamat.get('bulan');
  const bulanDiminta = diminta && tanggalSah(`${diminta}-01`) ? diminta : null;
  const tahunDiminta = tanggalSah(`${alamat.get('tahun')}-01-01`) ? alamat.get('tahun') : null;
  const tahun = Number((bulanDiminta ?? tahunDiminta ?? bulanIni).slice(0, 4));
  const { data, galat } = useData<AnalisisTahun>(`/api/analisis?tahun=${tahun}`);
  /** Menyala setelah sebuah bulan ditekan, supaya layar bergulir ke rinciannya begitu datanya datang. */
  const perluGulir = useRef(false);
  const gulirBilaPerlu = useCallback((atas: HTMLElement | null) => {
    if (!perluGulir.current) return;
    perluGulir.current = false;
    const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
    atas?.scrollIntoView({ behavior: tenang ? 'auto' : 'smooth', block: 'start' });
  }, []);

  // Bulan yang ditampilkan: yang ada jualannya, ditambah bulan berjalan.
  const tampil = data?.bulan.filter((b) => b.hariJualan > 0 || b.bulan === bulanIni) ?? [];
  const bulan = pilihBulan(tampil, bulanDiminta, bulanIni);
  const tersedia = data?.tahunTersedia ?? [];

  return (
    <>
      <KepalaHalaman judul="Analisis Untung" atas={cabang?.namaCabang}>
        <Select
          className="input-auto"
          aria-label="Pilih tahun"
          value={tahun}
          onChange={(e) => setAlamat({ tahun: e.target.value }, { replace: true })}
        >
          {(tersedia.includes(tahun) ? tersedia : [tahun, ...tersedia]).map((t) => <option key={t}>{t}</option>)}
        </Select>
      </KepalaHalaman>
      <div className="stack">
        {galat ? <GagalMuat pesan={galat} /> : !data ? <Memuat /> : (
          <HasilTahun
            data={data}
            tampil={tampil}
            bulan={bulan}
            onPilih={(pilihan) => {
              perluGulir.current = true;
              setAlamat({ bulan: pilihan }, { replace: true });
            }}
          />
        )}
      </div>
      <div className="stack">{bulan && <HasilBulan bulan={bulan} onTampil={gulirBilaPerlu} />}</div>
    </>
  );
}

/** Tanpa pilihan: bulan ini bila sudah ada jualannya, lalu bulan terakhir yang ada jualannya. */
function pilihBulan(tampil: AnalisisTahun['bulan'], diminta: string | null, bulanIni: string): string | undefined {
  const jualan = tampil.filter((b) => b.hariJualan > 0);
  const pilihan = tampil.find((b) => b.bulan === diminta)
    ?? jualan.find((b) => b.bulan === bulanIni) ?? jualan.at(-1) ?? tampil.at(-1);
  return pilihan?.bulan;
}
