import type { ReactNode } from 'react';
import { GambarMenu } from '@/components/gambar-menu';
import { cn } from '@/lib/cn';
import { angka } from '@/lib/format';
import type { StatistikMenu } from '../../../shared/kontrak/jawaban';

/** 55.7 menjadi "55,7%". */
export const persenTeks = (nilai: number) => `${nilai.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;

interface PropertiBatang {
  nama: ReactNode;
  /** Panjang batang dalam persen. */
  panjang: number;
  teratas: boolean;
  nilai: string;
  keterangan: string;
}

export function BatangDatar({ nama, panjang, teratas, nilai, keterangan }: PropertiBatang) {
  return (
    <li>
      <span className="hbar-name">{nama}</span>
      <span className="hbar-track">
        <span className={cn('hbar-fill', teratas && 'top')} style={{ width: `${panjang}%` }} />
      </span>
      <span className="hbar-val">
        <strong>{nilai}</strong>
        <small>{keterangan}</small>
      </span>
    </li>
  );
}

/** Perbandingan porsi laku tiap menu, dari yang paling laku. */
export function BatangMenu({ daftar, keterangan }: { daftar: StatistikMenu[]; keterangan: (m: StatistikMenu) => string }) {
  const laku = daftar.filter((m) => m.laku > 0);
  const terbanyak = Math.max(...laku.map((m) => m.laku));
  if (laku.length === 0) return <div className="empty-mini">Belum ada yang laku.</div>;
  return (
    <ul className="hbars">
      {laku.map((m, i) => (
        <BatangDatar
          key={m.kodeMenu}
          nama={<><span className="pic-sm"><GambarMenu kunci={m.gambar} /></span>{m.namaMenu}</>}
          panjang={Math.max(2, (m.laku / terbanyak) * 100)}
          teratas={i === 0}
          nilai={`${angka(m.laku)} porsi`}
          keterangan={keterangan(m)}
        />
      ))}
    </ul>
  );
}
