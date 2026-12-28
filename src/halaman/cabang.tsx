import { useState } from 'react';
import { IkonCabang, IkonCek, IkonHapus, IkonTambah, IkonUbah } from '@/components/ikon';
import { Isian } from '@/components/isian';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { konfirmasi } from '@/components/konfirmasi';
import { Modal } from '@/components/modal';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import { api, pesanGalat } from '@/lib/api';
import { cn } from '@/lib/cn';
import { angka, rupiah } from '@/lib/format';
import { muatUlangCabang, pakaiCabang, useSesi } from '@/lib/sesi';
import type { Cabang as DataCabang } from '../../shared/kontrak/jawaban';

const UPAH_BAWAAN = 50_000;
const alamatCabang = (kodeCabang: string) => `/api/cabang/${encodeURIComponent(kodeCabang)}`;

export function Cabang() {
  const { cabang: aktif, daftarCabang } = useSesi();
  /** undefined: formulir tertutup. null: menambah. Selain itu: mengubah. */
  const [diubah, setDiubah] = useState<DataCabang | null>();

  async function hapus(c: DataCabang) {
    if (!await konfirmasi({ judul: `Hapus ${c.namaCabang}?`, pesan: c.alamat, labelYa: 'Hapus cabang' })) return;
    try {
      await api.hapus(alamatCabang(c.kodeCabang));
      toast(`${c.namaCabang} dihapus.`);
      await muatUlangCabang();
    } catch (salah) {
      toast(pesanGalat(salah), 'error');
    }
  }

  async function simpan(isian: FormData) {
    const upah = isian.get('upahHarian');
    const isi = { ...Object.fromEntries(isian), upahHarian: upah === '' ? null : Number(upah) };
    const hasil = diubah
      ? await api.put<DataCabang>(alamatCabang(diubah.kodeCabang), isi)
      : await api.post<DataCabang>('/api/cabang', isi);
    toast(`${hasil.namaCabang} ${diubah ? 'diperbarui' : 'ditambahkan'}.`);
    await muatUlangCabang();
  }

  return (
    <>
      <KepalaHalaman judul="Cabang">
        <Button onClick={() => setDiubah(null)}>
          <IkonTambah />
          Tambah cabang
        </Button>
      </KepalaHalaman>
      <div className="cabang-grid">
        {daftarCabang.map((c) => {
          const dipakai = c.kodeCabang === aktif?.kodeCabang;
          return (
            <article key={c.kodeCabang} className={cn('card cabang-card', dipakai && 'aktif')}>
              <div className="cabang-top">
                <span className="cabang-icon">
                  <IkonCabang />
                </span>
                <span className="badge badge-soft">{c.kodeCabang}</span>
                {dipakai && (
                  <span className="badge badge-ok">
                    <IkonCek />
                    Dipakai
                  </span>
                )}
              </div>
              <h3>{c.namaCabang}</h3>
              <p className="muted">{c.alamat}</p>
              <dl className="mini-dl">
                <div>
                  <dt>Upah harian</dt>
                  <dd>{rupiah(c.upahHarian)}</dd>
                </div>
                <div>
                  <dt>Hari dicatat</dt>
                  <dd>{angka(c.jumlahHari)}</dd>
                </div>
              </dl>
              <div className="row-actions">
                {!dipakai && (
                  <Button size="sm" onClick={() => pakaiCabang(c.kodeCabang)}>
                    Pakai
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => setDiubah(c)}>
                  <IkonUbah />
                  Ubah
                </Button>
                {daftarCabang.length > 1 && c.jumlahHari === 0 && (
                  <Button variant="dangerGhost" size="icon" aria-label={`Hapus ${c.namaCabang}`} onClick={() => hapus(c)}>
                    <IkonHapus />
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <Modal
        buka={diubah !== undefined}
        onTutup={() => setDiubah(undefined)}
        judul={diubah ? `Ubah ${diubah.namaCabang}` : 'Tambah cabang'}
        labelKirim={diubah ? 'Simpan' : 'Tambah'}
        onKirim={simpan}
      >
        <div className="grid grid-2">
          <Isian
            name="kodeCabang"
            label="Kode"
            defaultValue={diubah?.kodeCabang}
            hint="2–5 huruf/angka"
            maxLength={5}
            placeholder="BSD"
            autoCapitalize="characters"
            readOnly={!!diubah}
          />
          <Isian
            name="upahHarian"
            label="Upah harian"
            type="number"
            prefix="Rp"
            defaultValue={diubah?.upahHarian ?? UPAH_BAWAAN}
            min={0}
            step={1000}
            inputMode="numeric"
          />
        </div>
        <Isian name="namaCabang" label="Nama cabang" defaultValue={diubah?.namaCabang} maxLength={100} placeholder="Cabang BSD" />
        <Isian name="alamat" label="Alamat" defaultValue={diubah?.alamat} maxLength={200} placeholder="Jl. ..., Tangerang Selatan" />
      </Modal>
    </>
  );
}
