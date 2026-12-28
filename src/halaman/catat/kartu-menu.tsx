import { GambarMenu } from '@/components/gambar-menu';
import { IkonKurang, IkonTambah } from '@/components/ikon';
import { cn } from '@/lib/cn';
import { angka, rupiah } from '@/lib/format';
import type { HasilPerMenu } from '../../../shared/kontrak/jawaban';
import { geserPorsi, hanyaAngka, type HitunganMenu, type IsiPorsi, type Kesalahan } from './isian-catatan';

interface PropertiKartu {
  menu: HasilPerMenu;
  porsi: IsiPorsi;
  hitungan: HitunganMenu;
  kesalahan: Kesalahan;
  onUbah: (kolom: keyof IsiPorsi, nilai: string) => void;
}

export function KartuMenu({ menu, porsi, hitungan, kesalahan, onUbah }: PropertiKartu) {
  const { kodeMenu, namaMenu, gambar, hargaJual, untungPerPorsi } = menu;
  const { keadaan, laku, untung } = hitungan;
  const pesan = {
    bawa: kesalahan[`bawa:${kodeMenu}`],
    sisa: keadaan === 'lebih' ? 'Sisa lebih dari bawa' : kesalahan[`sisa:${kodeMenu}`],
  };
  const salah = pesan.bawa ?? pesan.sisa;
  const idPesan = `pesan-${kodeMenu}`;

  return (
    <article className={cn('menu-card', keadaan !== 'kosong' && 'isi')}>
      <div className="menu-pic">
        <GambarMenu kunci={gambar} />
      </div>
      <h3>{namaMenu}</h3>
      <p className="menu-price">
        {rupiah(hargaJual)} <span>· untung {rupiah(untungPerPorsi)}</span>
      </p>
      <div className="qty-grid">
        {([['bawa', 'Bawa'], ['sisa', 'Sisa']] as const).map(([kolom, label]) => (
          <div key={kolom} className="qty">
            <span className="qty-label">{label}</span>
            <div className="stepper">
              <button
                type="button"
                tabIndex={-1}
                aria-label={`Kurangi ${kolom} ${namaMenu}`}
                onClick={() => onUbah(kolom, geserPorsi(kolom, porsi[kolom], -1))}
              >
                <IkonKurang />
              </button>
              <input
                id={`${kolom}:${kodeMenu}`}
                className={pesan[kolom] && 'is-invalid'}
                inputMode="numeric"
                enterKeyHint="next"
                autoComplete="off"
                placeholder="0"
                value={porsi[kolom]}
                aria-label={`${label} ${namaMenu}`}
                aria-invalid={pesan[kolom] ? true : undefined}
                aria-describedby={pesan[kolom] ? idPesan : undefined}
                onChange={(e) => onUbah(kolom, hanyaAngka(e.target.value, 6))}
              />
              <button
                type="button"
                tabIndex={-1}
                aria-label={`Tambah ${kolom} ${namaMenu}`}
                onClick={() => onUbah(kolom, geserPorsi(kolom, porsi[kolom], 1))}
              >
                <IkonTambah />
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="menu-foot">
        <span className="laku-auto">
          {salah ? (
            <span className="neg" id={idPesan}>
              {salah}
            </span>
          ) : keadaan === 'siap' ? (
            <>
              Laku <strong>{angka(laku)}</strong>
            </>
          ) : keadaan === 'belum' && 'Sisa belum diisi'}
        </span>
        <span className="untung">{laku > 0 && `+${rupiah(untung)}`}</span>
      </div>
    </article>
  );
}
