import { lazy, Suspense } from 'react';
import { rupiah } from '@/lib/format';

export interface Batang {
  /** Teks di bawah batang, misalnya "Sen". */
  label: string;
  sublabel?: string;
  nilai: number;
  /** Batang yang ditonjolkan, misalnya hari ini. */
  sorot?: boolean;
  /** Nama lengkapnya, untuk keterangan saat ditunjuk dan untuk tabel pendamping. */
  judul: string;
  /** Pengganti nilainya, misalnya "Libur". */
  keterangan?: string;
}

export interface PropertiGrafik {
  data: Batang[];
  tinggi: number;
  /** Menulis nilai di atas batang bila tempatnya cukup. */
  tampilNilai?: boolean;
}

const GrafikBatang = lazy(() => import('./grafik-batang'));

/** Grafik batang dengan tabel pendamping untuk pembaca layar. `judul` menjelaskan isinya. */
export function Grafik({ judul, ...grafik }: PropertiGrafik & { judul: string }) {
  if (grafik.data.length === 0) return <div className="chart-empty">Belum ada data.</div>;
  return (
    <>
      <Suspense fallback={<div style={{ height: grafik.tinggi }} />}>
        <GrafikBatang {...grafik} />
      </Suspense>
      <table className="sr-only">
        <caption>{judul}</caption>
        <tbody>
          {grafik.data.map((d) => (
            <tr key={d.judul}>
              <th scope="row">{d.judul}</th>
              <td>{d.keterangan ?? rupiah(d.nilai)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
