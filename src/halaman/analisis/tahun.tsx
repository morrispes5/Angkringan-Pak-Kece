import { Grafik } from '@/components/grafik';
import { Card, CardHead } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { angka, rupiah } from '@/lib/format';
import { bagiBulat } from '../../../shared/domain/pembulatan';
import { namaBulan } from '../../../shared/domain/tanggal';
import type { AnalisisTahun } from '../../../shared/kontrak/jawaban';
import { BatangMenu, persenTeks } from './batang';

interface PropertiTahun {
  data: AnalisisTahun;
  tampil: AnalisisTahun['bulan'];
  bulan: string | undefined;
  onPilih: (bulan: string) => void;
}

export function HasilTahun({ data: d, tampil, bulan, onPilih }: PropertiTahun) {
  if (tampil.length === 0) {
    return (
      <Card>
        <div className="empty-mini">Belum ada catatan jualan di tahun {d.tahun}.</div>
      </Card>
    );
  }
  const { untungBersih, hariDicatat } = d.total;
  const bulanJualan = tampil.filter((b) => b.hariJualan > 0).length;
  const terlaris = d.perMenu.find((m) => m.laku > 0);
  return (
    <>
      <section className="stat-row stat-row-4">
        <div className="stat stat-main">
          <span className="stat-label">Untung bersih {d.tahun}</span>
          <strong className={cn('stat-value', untungBersih < 0 && 'neg')}>{rupiah(untungBersih)}</strong>
          <span className="stat-sub">dari {angka(hariDicatat)} hari jualan</span>
        </div>
        <div className="stat">
          <span className="stat-label">Rata-rata per bulan</span>
          <strong className="stat-value">{rupiah(bagiBulat(untungBersih, bulanJualan))}</strong>
          <span className="stat-sub">{bulanJualan} bulan jualan</span>
        </div>
        <div className="stat">
          <span className="stat-label">Hari libur</span>
          <strong className="stat-value">{angka(d.hariLibur)} hari</strong>
          <span className="stat-sub">tidak jualan</span>
        </div>
        <div className="stat">
          <span className="stat-label">Paling laku</span>
          <strong className="stat-value">{terlaris?.namaMenu ?? '-'}</strong>
          <span className="stat-sub">{terlaris && `${angka(terlaris.laku)} porsi · ${persenTeks(terlaris.persenLaku)}`}</span>
        </div>
      </section>

      <Card>
        <CardHead>
          <h2>Untung per bulan</h2>
          <span className="muted small">Klik bulan untuk lihat per hari</span>
        </CardHead>
        <div className="chart-box">
          <Grafik
            judul={`Untung bersih per bulan ${d.tahun}`}
            tinggi={220}
            data={tampil.map((b) => ({
              label: namaBulan(`${b.bulan}-01`).slice(0, 3),
              nilai: b.ringkasan.untungBersih,
              sorot: b.bulan === bulan,
              judul: b.label,
            }))}
          />
        </div>
        <div className="bulan-grid">
          {tampil.map((b) => (
            <button
              key={b.bulan}
              type="button"
              className={cn('bulan-card', b.bulan === bulan && 'active')}
              aria-pressed={b.bulan === bulan}
              onClick={() => onPilih(b.bulan)}
            >
              <span className="bulan-nama">{b.label}</span>
              <strong className={cn(b.ringkasan.untungBersih < 0 && 'neg')}>
                {b.hariJualan > 0 ? rupiah(b.ringkasan.untungBersih) : 'Belum ada'}
              </strong>
              <span className="bulan-sub">
                {b.hariJualan} hari jualan{b.hariLibur > 0 && <> · <em>{b.hariLibur} libur</em></>}
              </span>
              {b.menuTerlaris && <span className="bulan-sub">Terlaris: {b.menuTerlaris}</span>}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <CardHead>
          <h2>Menu paling laku {d.tahun}</h2>
          <span className="muted small">jumlah porsi laku · porsi dari semua</span>
        </CardHead>
        <BatangMenu daftar={d.perMenu} keterangan={(m) => persenTeks(m.persenLaku)} />
      </Card>
    </>
  );
}
