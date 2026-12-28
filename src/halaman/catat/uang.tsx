import type { ComponentProps } from 'react';
import { IkonCek, IkonHapus, IkonKanan, IkonTambah } from '@/components/ikon';
import { Isian } from '@/components/isian';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import { statusKas, type Ringkasan } from '../../../shared/domain/hitung';
import { hanyaAngka, type IsiFormulir } from './isian-catatan';

type PropertiUang = Omit<ComponentProps<typeof Isian>, 'onChange'> & { onUbah: (nilai: string) => void };

function IsianUang({ onUbah, ...sisanya }: PropertiUang) {
  return (
    <Isian
      prefix="Rp"
      inputMode="numeric"
      enterKeyHint="next"
      autoComplete="off"
      placeholder="0"
      onChange={(e) => onUbah(hanyaAngka(e.target.value, 10))}
      {...sisanya}
    />
  );
}

interface PropertiBagianUang {
  isi: IsiFormulir;
  ringkasan: Ringkasan;
  /** `kolom` adalah nama kotak yang berubah, supaya tanda salahnya bisa dihapus. */
  onUbah: (kolom: string, perubahan: Partial<IsiFormulir>) => void;
}

/** Upah, daftar pengeluaran lain, dan pencocokan uang masuk. */
export function BagianUang({ isi, ringkasan, onUbah }: PropertiBagianUang) {
  const { biaya } = isi;
  const ubahBaris = (id: number, kolom: 'nominal' | 'keterangan', nilai: string) =>
    onUbah(`${kolom}:${id}`, { biaya: biaya.map((b) => (b.id === id ? { ...b, [kolom]: nilai } : b)) });
  const hapusBaris = (id: number) => onUbah(`nominal:${id}`, { biaya: biaya.filter((b) => b.id !== id) });
  const tambahBaris = () => {
    const id = Math.max(...biaya.map((b) => b.id)) + 1;
    onUbah('biaya', { biaya: [...biaya, { id, nominal: '', keterangan: '' }] });
  };

  return (
    <Card className="uang">
      {biaya.map((b, i) => {
        // Baris pertama menempati susunan yang sama dengan acuan. Baris berikutnya berada di bawahnya.
        const nomor = i === 0 ? '' : ` ${i + 1}`;
        return (
          <div key={b.id} className={i === 0 ? 'uang-grid' : 'uang-grid biaya-lanjutan'}>
            {i === 0 && (
              <IsianUang name="upahHarian" label="Upah harian" value={isi.upah} onUbah={(upah) => onUbah('upahHarian', { upah })} />
            )}
            <IsianUang
              name={`nominal:${b.id}`}
              label={`Pengeluaran lain${nomor}`}
              value={b.nominal}
              onUbah={(nominal) => ubahBaris(b.id, 'nominal', nominal)}
            />
            <div className="biaya-ket">
              <Isian
                name={`keterangan:${b.id}`}
                label={`Untuk apa${nomor}`}
                value={b.keterangan}
                maxLength={100}
                placeholder="Beli areng"
                enterKeyHint="next"
                onChange={(e) => ubahBaris(b.id, 'keterangan', e.target.value)}
              />
              {biaya.length > 1 && (
                <Button variant="dangerGhost" size="icon" aria-label={`Hapus pengeluaran lain${nomor || ' 1'}`} onClick={() => hapusBaris(b.id)}>
                  <IkonHapus />
                </Button>
              )}
            </div>
          </div>
        );
      })}
      <Button variant="ghost" size="sm" className="biaya-tambah" onClick={tambahBaris}>
        <IkonTambah />
        Tambah pengeluaran
      </Button>
      <details className="cek-detail" open>
        <summary>
          <IkonKanan />
          Cocokkan uang masuk (QRIS + tunai) <span className="muted">· boleh dilewati</span>
        </summary>
        <div className="uang-grid">
          <IsianUang name="uangQris" label="Uang QRIS" value={isi.qris} onUbah={(qris) => onUbah('uangQris', { qris })} />
          <IsianUang name="uangTunai" label="Uang tunai" value={isi.tunai} onUbah={(tunai) => onUbah('uangTunai', { tunai })} />
          <div className="cek-uang" aria-live="polite">
            <HasilCek ringkasan={ringkasan} />
          </div>
        </div>
      </details>
    </Card>
  );
}

/** Selisih hanya informasi. Tidak pernah mengubah untung. */
function HasilCek({ ringkasan: { selisihKas, uangMasuk, omzet } }: { ringkasan: Ringkasan }) {
  switch (statusKas(selisihKas)) {
    case 'BELUM':
      return <span className="muted">Belum diperiksa · harusnya ada {rupiah(omzet)}</span>;
    case 'PAS':
      return (
        <span className="ok">
          <IkonCek />
          Pas {rupiah(uangMasuk)}
        </span>
      );
    case 'KURANG':
      return <span className="neg">Kurang {rupiah(Math.abs(selisihKas ?? 0))}</span>;
    case 'LEBIH':
      return <span className="ok">Lebih {rupiah(selisihKas ?? 0)}</span>;
  }
}
