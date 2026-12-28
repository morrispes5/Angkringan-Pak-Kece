import type { ReactNode } from 'react';
import { IkonKosong, IkonPeringatan } from '@/components/ikon';

export function Memuat({ teks = 'Memuat data...' }: { teks?: string }) {
  return (
    <div className="loading-block" role="status">
      <div className="skeleton-grid" aria-hidden="true">
        <div className="skeleton sk-card" />
        <div className="skeleton sk-card" />
        <div className="skeleton sk-card" />
        <div className="skeleton sk-card" />
      </div>
      <div className="skeleton sk-wide" aria-hidden="true" />
      <span className="loading-text">
        <span className="spinner" />
        {teks}
      </span>
    </div>
  );
}

interface PropertiKosong {
  judul: string;
  teks?: string;
  ikon?: ReactNode;
  aksi?: ReactNode;
}

export function Kosong({ judul, teks, ikon = <IkonKosong />, aksi }: PropertiKosong) {
  return (
    <div className="empty">
      <div className="empty-icon">{ikon}</div>
      <h3>{judul}</h3>
      {teks && <p>{teks}</p>}
      {aksi}
    </div>
  );
}

export function GagalMuat({ pesan }: { pesan: string }) {
  return (
    <div className="alert alert-error" role="alert">
      <IkonPeringatan />
      <div>
        <strong>Gagal memuat data.</strong> {pesan}
      </div>
    </div>
  );
}
