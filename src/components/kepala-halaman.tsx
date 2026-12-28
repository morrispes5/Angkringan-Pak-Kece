import type { ReactNode } from 'react';

interface PropertiKepala {
  judul: string;
  /** Teks kecil di atas judul. */
  atas?: string;
  /** Tombol atau pilihan di sisi kanan. */
  children?: ReactNode;
}

export function KepalaHalaman({ judul, atas, children }: PropertiKepala) {
  return (
    <header className="page-head">
      <div>
        {atas && <p className="eyebrow">{atas}</p>}
        <h1>{judul}</h1>
      </div>
      {children}
    </header>
  );
}
