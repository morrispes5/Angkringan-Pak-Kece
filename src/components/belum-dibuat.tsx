import { Kosong } from '@/components/keadaan';
import { Card } from '@/components/ui/card';

/** SEMENTARA. Dihapus setelah semua halaman terisi. */
export function BelumDibuat({ milestone }: { milestone: number }) {
  return (
    <Card>
      <Kosong judul="Halaman ini belum diisi" teks={`Dikerjakan pada Milestone ${milestone}.`} />
    </Card>
  );
}
