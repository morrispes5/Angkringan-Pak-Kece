import { useState } from 'react';
import { IkonHapus, IkonKategori, IkonTambah, IkonUbah } from '@/components/ikon';
import { Isian } from '@/components/isian';
import { GagalMuat, Kosong, Memuat } from '@/components/keadaan';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { konfirmasi } from '@/components/konfirmasi';
import { Modal } from '@/components/modal';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api, pesanGalat } from '@/lib/api';
import { angka } from '@/lib/format';
import { useData } from '@/lib/pakai-data';
import type { Kategori as DataKategori, Menu } from '../../shared/kontrak/jawaban';

const alamatKategori = (nama: string) => `/api/kategori/${encodeURIComponent(nama)}`;

export function Kategori() {
  const kategori = useData<DataKategori[]>('/api/kategori');
  const menu = useData<Menu[]>('/api/menu');
  /** undefined: formulir tertutup. null: menambah. Selain itu: nama kategori yang diubah. */
  const [diubah, setDiubah] = useState<string | null>();
  const galat = kategori.galat ?? menu.galat;

  function muatUlang() {
    kategori.muatUlang();
    menu.muatUlang();
  }

  async function hapus(nama: string) {
    if (!await konfirmasi({ judul: `Hapus kategori ${nama}?`, pesan: 'Kategori akan dihapus.', labelYa: 'Hapus' })) return;
    try {
      await api.hapus(alamatKategori(nama));
      toast(`Kategori ${nama} dihapus.`);
      muatUlang();
    } catch (salah) {
      toast(pesanGalat(salah), 'error');
    }
  }

  async function simpan(isian: FormData) {
    const isi = Object.fromEntries(isian);
    const hasil = diubah
      ? await api.put<DataKategori>(alamatKategori(diubah), isi)
      : await api.post<DataKategori>('/api/kategori', isi);
    toast(`Kategori ${hasil.namaKategori} ${diubah ? 'diperbarui' : 'ditambahkan'}.`);
    muatUlang();
  }

  return (
    <>
      <KepalaHalaman judul="Kategori">
        <Button onClick={() => setDiubah(null)}>
          <IkonTambah />
          Tambah kategori
        </Button>
      </KepalaHalaman>
      <Card className="narrow">
        {galat ? <GagalMuat pesan={galat} /> : !kategori.data || !menu.data ? <Memuat /> : kategori.data.length === 0 ? (
          <Kosong judul="Belum ada kategori" ikon={<IkonKategori />} />
        ) : (
          <ul className="simple-list">
            {kategori.data.map(({ namaKategori: nama }) => {
              const jumlah = menu.data?.filter((m) => m.namaKategori === nama).length ?? 0;
              return (
                <li key={nama}>
                  <span className="simple-list-main">
                    <strong>{nama}</strong>
                    <span className="muted">{angka(jumlah)} menu</span>
                  </span>
                  <span className="row-actions">
                    <Button variant="ghost" size="sm" onClick={() => setDiubah(nama)}>
                      <IkonUbah />
                      Ubah
                    </Button>
                    {jumlah === 0 && (
                      <Button variant="dangerGhost" size="icon" aria-label={`Hapus ${nama}`} onClick={() => hapus(nama)}>
                        <IkonHapus />
                      </Button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Modal
        buka={diubah !== undefined}
        onTutup={() => setDiubah(undefined)}
        judul={diubah ? `Ubah ${diubah}` : 'Tambah kategori'}
        labelKirim={diubah ? 'Simpan' : 'Tambah'}
        onKirim={simpan}
      >
        <Isian name="namaKategori" label="Nama kategori" defaultValue={diubah ?? undefined} maxLength={50} placeholder="Sate & Lauk" />
      </Modal>
    </>
  );
}
