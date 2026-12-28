import { useState } from 'react';
import { IkonHapus, IkonTambah, IkonUbah } from '@/components/ikon';
import { Isian } from '@/components/isian';
import { GagalMuat, Memuat } from '@/components/keadaan';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { konfirmasi } from '@/components/konfirmasi';
import { Modal } from '@/components/modal';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api, pesanGalat } from '@/lib/api';
import { angka, inisial } from '@/lib/format';
import { useData } from '@/lib/pakai-data';
import { perbaruiAdmin, useSesi } from '@/lib/sesi';
import { SANDI_TERPENDEK } from '../../shared/kontrak/batas';
import type { Admin as DataAdmin } from '../../shared/kontrak/jawaban';

const alamatAdmin = (username: string) => `/api/admin/${encodeURIComponent(username)}`;

export function Admin() {
  const { admin: saya } = useSesi();
  const { data, galat, muatUlang } = useData<DataAdmin[]>('/api/admin');
  /** undefined: formulir tertutup. null: menambah. Selain itu: mengubah. */
  const [diubah, setDiubah] = useState<DataAdmin | null>();

  async function hapus(a: DataAdmin) {
    if (!await konfirmasi({ judul: `Hapus admin @${a.username}?`, pesan: a.namaLengkap, labelYa: 'Hapus admin' })) return;
    try {
      await api.hapus(alamatAdmin(a.username));
      toast(`Admin @${a.username} dihapus.`);
      muatUlang();
    } catch (salah) {
      toast(pesanGalat(salah), 'error');
    }
  }

  async function simpan(isian: FormData) {
    const isi = Object.fromEntries(isian);
    const hasil = diubah
      ? await api.put<DataAdmin>(alamatAdmin(diubah.username), isi)
      : await api.post<DataAdmin>('/api/admin', isi);
    if (hasil.username === saya.username) perbaruiAdmin(hasil);
    toast(`Admin @${hasil.username} ${diubah ? 'diperbarui' : 'ditambahkan'}.`);
    muatUlang();
  }

  return (
    <>
      <KepalaHalaman judul="Admin">
        <Button onClick={() => setDiubah(null)}>
          <IkonTambah />
          Tambah admin
        </Button>
      </KepalaHalaman>
      <Card className="narrow">
        {galat ? <GagalMuat pesan={galat} /> : !data ? <Memuat /> : (
          <ul className="simple-list">
            {data.map((a) => (
              <li key={a.username}>
                <span className="avatar">{inisial(a.namaLengkap)}</span>
                <span className="simple-list-main">
                  <strong>
                    {a.namaLengkap} {a.username === saya.username && <span className="badge badge-ok">Anda</span>}
                  </strong>
                  <span className="muted">
                    @{a.username} · {angka(a.jumlahCatatan)} hari dicatat
                  </span>
                </span>
                <span className="row-actions">
                  <Button variant="ghost" size="sm" onClick={() => setDiubah(a)}>
                    <IkonUbah />
                    Ubah
                  </Button>
                  {a.username !== saya.username && a.jumlahCatatan === 0 && (
                    <Button variant="dangerGhost" size="icon" aria-label={`Hapus ${a.username}`} onClick={() => hapus(a)}>
                      <IkonHapus />
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Modal
        buka={diubah !== undefined}
        onTutup={() => setDiubah(undefined)}
        judul={diubah ? `Ubah @${diubah.username}` : 'Tambah admin'}
        labelKirim={diubah ? 'Simpan' : 'Tambah'}
        onKirim={simpan}
      >
        <Isian
          name="username"
          label="Username"
          defaultValue={diubah?.username}
          hint={diubah ? undefined : 'Tanpa spasi'}
          maxLength={30}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          readOnly={!!diubah}
        />
        <Isian name="namaLengkap" label="Nama lengkap" defaultValue={diubah?.namaLengkap} maxLength={100} autoComplete="off" />
        <Isian
          name="password"
          label={diubah ? 'Password baru (boleh kosong)' : 'Password'}
          type="password"
          hint={`Minimal ${SANDI_TERPENDEK} karakter`}
          maxLength={100}
          autoComplete="new-password"
        />
      </Modal>
    </>
  );
}
