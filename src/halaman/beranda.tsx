import { Link } from 'react-router';
import { Grafik } from '@/components/grafik';
import { IkonCatat, IkonKanan, IkonUbah } from '@/components/ikon';
import { GagalMuat, Memuat } from '@/components/keadaan';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { Lampu } from '@/components/lampu';
import { Button } from '@/components/ui/button';
import { Card, CardHead } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { angka, rupiah } from '@/lib/format';
import { useData } from '@/lib/pakai-data';
import { useSesi } from '@/lib/sesi';
import type { Ringkasan } from '../../shared/domain/hitung';
import { hariIni, salam, tanggalHari } from '../../shared/domain/tanggal';
import type { Beranda as DataBeranda } from '../../shared/kontrak/jawaban';

export function Beranda() {
  const { admin, cabang } = useSesi();
  const { data, galat } = useData<DataBeranda>('/api/beranda');
  // Keterangan dalam kurung pada nama, misalnya "Budi (kasir)", tidak ikut disapa.
  const nama = admin.namaLengkap.replace(/\s*\(.*?\)/g, '').trim();
  return (
    <>
      <KepalaHalaman
        judul={`${salam()}, ${nama}`}
        atas={`${tanggalHari(data?.tanggal ?? hariIni())} · ${cabang?.namaCabang ?? ''}`}
      />
      {galat ? <GagalMuat pesan={galat} /> : !data ? <Memuat /> : <IsiBeranda data={data} />}
    </>
  );
}

function IsiBeranda({ data: d }: { data: DataBeranda }) {
  return (
    <>
      {d.hariIniDicatat ? <SudahDicatat hariIni={d.hariIni} /> : (
        <section className="hero hero-empty">
          <div className="hero-art">
            <Lampu />
          </div>
          <div className="hero-body">
            <span className="hero-label">Hari ini</span>
            <strong className="hero-value">Belum dicatat</strong>
          </div>
          <Button asChild size="lg">
            <Link to="/catat">
              <IkonCatat />
              Catat sekarang
            </Link>
          </Button>
        </section>
      )}

      <section className="stat-row">
        {([['Minggu ini', d.mingguIni], ['Bulan ini', d.bulanIni], ['Tahun ini', d.tahunIni]] as const).map(([label, r]) => (
          <Link key={label} className="stat" to="/analisis">
            <span className="stat-label">{label}</span>
            <strong className={cn('stat-value', r.untungBersih < 0 && 'neg')}>{rupiah(r.untungBersih)}</strong>
            <span className="stat-sub">
              {angka(r.hariDicatat)} hari · {angka(r.laku)} laku
            </span>
          </Link>
        ))}
      </section>

      <Card>
        <CardHead>
          <h2>7 hari terakhir</h2>
          <Link className="link" to="/analisis">
            Lihat analisis <IkonKanan />
          </Link>
        </CardHead>
        <div className="chart-box">
          <Grafik
            judul="Untung bersih tujuh hari terakhir"
            tinggi={200}
            data={d.tujuhHari.map(({ label, ringkasan }, i) => {
              // "Sel, 24 Nov 2026" menjadi "Sel" dan "24 Nov".
              const [hari = '', tanggal = ''] = label.split(', ');
              return {
                label: hari,
                sublabel: tanggal.split(' ').slice(0, 2).join(' '),
                nilai: ringkasan.untungBersih,
                sorot: i === d.tujuhHari.length - 1,
                judul: label,
              };
            })}
          />
        </div>
      </Card>
    </>
  );
}

function SudahDicatat({ hariIni: h }: { hariIni: Ringkasan }) {
  return (
    <section className="hero">
      <div className="hero-art">
        <Lampu />
      </div>
      <div className="hero-body">
        <span className="hero-label">Untung bersih hari ini</span>
        <strong className={cn('hero-value', h.untungBersih < 0 && 'neg')}>{rupiah(h.untungBersih)}</strong>
        <div className="chips">
          <span className="chip">{angka(h.laku)} laku</span>
          <span className="chip">{angka(h.sisa)} dibalikin</span>
          <span className="chip">Setor {rupiah(h.setor)}</span>
        </div>
      </div>
      <Button asChild variant="light">
        <Link to="/catat">
          <IkonUbah />
          Ubah
        </Link>
      </Button>
    </section>
  );
}
