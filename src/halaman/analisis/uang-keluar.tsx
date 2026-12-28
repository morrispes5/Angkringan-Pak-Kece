import { Link, useNavigate } from 'react-router';
import { Card, CardHead } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import { tanggalBulan } from '../../../shared/domain/periode';
import type { AnalisisBulan } from '../../../shared/kontrak/jawaban';

/** Upah dan pengeluaran lain satu bulan, dengan daftar pengeluaran lain per tanggal. */
export function UangKeluar({ data: { total: t, hariJualan, rincianPengeluaran } }: { data: AnalisisBulan }) {
  const pindah = useNavigate();
  const lain = rincianPengeluaran.filter((p) => p.kategori !== 'UPAH');
  return (
    <Card>
      <CardHead>
        <h2>Ke mana uang keluar?</h2>
        <span className="muted small">selain setor ke pusat</span>
      </CardHead>
      <div className="keluar-ringkas">
        <div>
          <span className="muted small">Upah harian</span>
          <strong>{rupiah(t.upah)}</strong>
          <small className="muted">{hariJualan} hari jualan, libur tidak dibayar</small>
        </div>
        <div>
          <span className="muted small">Pengeluaran lain</span>
          <strong>{rupiah(t.pengeluaranLain)}</strong>
          <small className="muted">{lain.length} kali</small>
        </div>
        <div>
          <span className="muted small">Total pengeluaran</span>
          <strong>{rupiah(t.pengeluaran)}</strong>
          <small className="muted">mengurangi untung barang {rupiah(t.untungBarang)}</small>
        </div>
      </div>
      {lain.length === 0 ? <div className="empty-mini">Bulan ini tidak ada pengeluaran lain selain upah.</div> : (
        <div className="table-wrap mt">
          <table className="table sheet">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Untuk apa</th>
                <th className="r">Nominal</th>
              </tr>
            </thead>
            <tbody>
              {lain.map((p) => (
                <tr key={p.noPengeluaran} className="row-link" onClick={() => pindah(`/catat?tanggal=${p.tanggal}`)}>
                  <td className="nowrap"><Link to={`/catat?tanggal=${p.tanggal}`}>{tanggalBulan(p.tanggal)}</Link></td>
                  <td>{p.keterangan}</td>
                  <td className="r num">{rupiah(p.nominal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td />
                <td>TOTAL</td>
                <td className="r num">{rupiah(t.pengeluaranLain)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </Card>
  );
}
