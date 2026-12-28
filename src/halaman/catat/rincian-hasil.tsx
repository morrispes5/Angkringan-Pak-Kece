import { Card, CardHead } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { rupiah } from '@/lib/format';
import type { Ringkasan } from '../../../shared/domain/hitung';

/** Urutan hitungan dari omzet sampai untung bersih, supaya pengelola bisa mencocokkannya sendiri. */
export function RincianHasil({ ringkasan: r }: { ringkasan: Ringkasan }) {
  const baris: [string, number, string?][] = [
    ['Omzet', r.omzet],
    ['Setor ke pusat', -r.setor],
    ['Untung barang', r.untungBarang, 'jumlah'],
    ['Upah dan pengeluaran lain', -r.pengeluaran],
    ['Untung bersih', r.untungBersih, 'jumlah akhir'],
  ];
  return (
    <Card>
      <CardHead>
        <h2>Rincian hasil</h2>
      </CardHead>
      <dl className="rincian-hasil">
        {baris.map(([label, nilai, kelas]) => (
          <div key={label} className={kelas}>
            <dt>{label}</dt>
            {/* Pengurang bernilai 0 tidak ditulis sebagai -Rp0. */}
            <dd className={cn(nilai < 0 && kelas && 'neg')}>{rupiah(nilai || 0)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
