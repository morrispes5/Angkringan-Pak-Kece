import { Link, useNavigate } from 'react-router';
import { Card, CardHead } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { angka, rupiah } from '@/lib/format';
import { hariIni, tanggalHari } from '../../../shared/domain/tanggal';
import type { AnalisisBulan } from '../../../shared/kontrak/jawaban';

/** Satu baris per tanggal, termasuk hari libur. Hanya menu yang laku di bulan itu yang punya kolom. */
export function TabelHarian({ data: d }: { data: AnalisisBulan }) {
  const pindah = useNavigate();
  const { total: t, hariTerbaik, hariTerendah } = d;
  const menu = d.menu.map((m, i) => ({ ...m, i })).filter(({ i }) => d.hari.some((h) => (h.laku[i] ?? 0) > 0));

  const untukApa = new Map<string, string[]>();
  for (const { kategori, tanggal, keterangan } of d.rincianPengeluaran) {
    if (kategori !== 'UPAH') untukApa.set(tanggal, [...(untukApa.get(tanggal) ?? []), keterangan]);
  }

  return (
    <Card>
      <CardHead>
        <h2>Tabel harian</h2>
        <span className="legend">
          <i className="lg lg-best" />paling untung <i className="lg lg-low" />paling sepi <i className="lg lg-libur" />libur
        </span>
      </CardHead>
      <div className="table-wrap">
        <table className="table sheet sheet-grid">
          <thead>
            <tr>
              <th className="c">Tgl</th>
              <th>Hari</th>
              {menu.map((m) => <th key={m.kodeMenu} className="r" title={`${m.namaMenu} (laku)`}>{m.namaMenu}</th>)}
              <th className="r">Total laku</th>
              <th className="r">Omzet</th>
              <th className="r">Upah</th>
              <th className="r" title="Beli es, areng, plastik, dll.">Pengeluaran lain</th>
              <th className="r">Untung bersih</th>
            </tr>
          </thead>
          <tbody>
            {d.hari.map(({ tanggal, tanggalKe, hari, status, laku, ringkasan: r }) => {
              if (status !== 'JUALAN') {
                const libur = status === 'LIBUR';
                return (
                  <tr key={tanggal} className={libur ? 'row-libur' : 'row-nanti'}>
                    <td className="c num">{tanggalKe}</td>
                    <td>{hari}</td>
                    <td colSpan={menu.length + 5} className="ket">
                      {libur ? 'Libur, tidak jualan' : tanggal === hariIni() ? 'Hari ini, belum dicatat' : 'Belum ada catatan'}
                    </td>
                  </tr>
                );
              }
              const alamat = `/catat?tanggal=${tanggal}`;
              const keterangan = untukApa.get(tanggal)?.join(', ');
              return (
                <tr
                  key={tanggal}
                  className={cn('row-link', tanggal === hariTerbaik?.tanggal ? 'row-best' : tanggal === hariTerendah?.tanggal && 'row-low')}
                  onClick={() => pindah(alamat)}
                >
                  <td className="c num"><Link to={alamat} aria-label={`Buka catatan ${tanggalHari(tanggal)}`}>{tanggalKe}</Link></td>
                  <td>{hari}</td>
                  {menu.map(({ kodeMenu, i }) => (
                    <td key={kodeMenu} className="r num">{laku[i] ? angka(laku[i]) : <span className="muted">0</span>}</td>
                  ))}
                  <td className="r num strong">{angka(r.laku)}</td>
                  <td className="r num">{rupiah(r.omzet)}</td>
                  <td className="r num">{rupiah(r.upah)}</td>
                  <td className="r num" title={keterangan}>
                    {r.pengeluaranLain ? <>{rupiah(r.pengeluaranLain)}<small className="cell-note">{keterangan}</small></> : <span className="muted">-</span>}
                  </td>
                  <td className={cn('r num strong', r.untungBersih < 0 && 'neg')}>{rupiah(r.untungBersih)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td />
              <td>TOTAL</td>
              {menu.map(({ kodeMenu, i }) => (
                <td key={kodeMenu} className="r num">{angka(d.hari.reduce((total, h) => total + (h.laku[i] ?? 0), 0))}</td>
              ))}
              <td className="r num">{angka(t.laku)}</td>
              <td className="r num">{rupiah(t.omzet)}</td>
              <td className="r num">{rupiah(t.upah)}</td>
              <td className="r num">{rupiah(t.pengeluaranLain)}</td>
              <td className={cn('r num', t.untungBersih < 0 && 'neg')}>{rupiah(t.untungBersih)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
