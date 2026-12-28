import { useState } from 'react';
import { Link } from 'react-router';
import { GambarMenu } from '@/components/gambar-menu';
import { IkonHapus, IkonTambah, IkonUbah } from '@/components/ikon';
import { Isian, IsianPilihan } from '@/components/isian';
import { GagalMuat, Kosong, Memuat } from '@/components/keadaan';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { konfirmasi } from '@/components/konfirmasi';
import { Modal } from '@/components/modal';
import { PilihGambar } from '@/components/pilih-gambar';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import { api, pesanGalat } from '@/lib/api';
import { rupiah } from '@/lib/format';
import { useData } from '@/lib/pakai-data';
import type { Kategori, Menu as DataMenu } from '../../shared/kontrak/jawaban';

const alamatMenu = (kodeMenu: string) => `/api/menu/${encodeURIComponent(kodeMenu)}`;
const angkaAtauKosong = (nilai: FormDataEntryValue | null) => (nilai === '' ? null : Number(nilai));

interface Formulir {
  /** null berarti menambah menu baru. */
  menu: DataMenu | null;
  kode: string;
}

export function Menu() {
  const { data: menu, galat: galatMenu, muatUlang } = useData<DataMenu[]>('/api/menu');
  const { data: kategori, galat: galatKategori } = useData<Kategori[]>('/api/kategori');
  const [formulir, setFormulir] = useState<Formulir>();
  const galat = galatMenu ?? galatKategori;

  async function bukaTambah() {
    if (!kategori?.length) {
      toast('Buat kategori menu terlebih dahulu.', 'error');
      return;
    }
    // Kode boleh diketik sendiri bila usulannya gagal dimuat.
    const { kodeMenu } = await api.get<{ kodeMenu: string }>('/api/menu/kode-berikutnya').catch(() => ({ kodeMenu: '' }));
    setFormulir({ menu: null, kode: kodeMenu });
  }

  async function hapus(m: DataMenu) {
    const setuju = await konfirmasi({
      judul: `Hapus ${m.namaMenu}?`, pesan: `${m.kodeMenu} · ${m.namaKategori}`, labelYa: 'Hapus menu',
    });
    if (!setuju) return;
    try {
      await api.hapus(alamatMenu(m.kodeMenu));
      toast(`${m.namaMenu} dihapus.`);
      muatUlang();
    } catch (salah) {
      toast(pesanGalat(salah), 'error');
    }
  }

  async function simpan(isian: FormData) {
    const isi = {
      ...Object.fromEntries(isian),
      hargaJual: angkaAtauKosong(isian.get('hargaJual')),
      hargaBeli: angkaAtauKosong(isian.get('hargaBeli')),
    };
    const lama = formulir?.menu;
    const hasil = lama
      ? await api.put<DataMenu>(alamatMenu(lama.kodeMenu), isi)
      : await api.post<DataMenu>('/api/menu', isi);
    toast(`${hasil.namaMenu} ${lama ? 'diperbarui' : 'ditambahkan'}.`);
    muatUlang();
  }

  return (
    <>
      <KepalaHalaman judul="Menu">
        <Button onClick={bukaTambah}>
          <IkonTambah />
          Tambah menu
        </Button>
      </KepalaHalaman>
      {galat ? <GagalMuat pesan={galat} /> : !menu || !kategori ? <Memuat /> : menu.length === 0 ? (
        <Kosong
          judul="Belum ada menu"
          aksi={kategori.length > 0 ? (
            <Button onClick={bukaTambah}>
              <IkonTambah />
              Tambah menu
            </Button>
          ) : (
            <Button asChild>
              <Link to="/data/kategori">
                <IkonTambah />
                Buat kategori dulu
              </Link>
            </Button>
          )}
        />
      ) : (
        <div className="menu-list">
          {menu.map((m) => (
            <article key={m.kodeMenu} className="card menu-row">
              <span className="pic-md">
                <GambarMenu kunci={m.gambar} />
              </span>
              <div className="menu-row-name">
                <strong>{m.namaMenu}</strong>
                <span className="muted">
                  {m.kodeMenu} · {m.namaKategori}
                </span>
              </div>
              <dl className="menu-row-prices">
                <div>
                  <dt>Jual</dt>
                  <dd>{rupiah(m.hargaJual)}</dd>
                </div>
                <div>
                  <dt>Setor</dt>
                  <dd>{rupiah(m.hargaBeli)}</dd>
                </div>
                <div>
                  <dt>Untung</dt>
                  <dd className="ok">{rupiah(m.untungPerPorsi)}</dd>
                </div>
              </dl>
              <div className="row-actions">
                <Button variant="ghost" size="sm" onClick={() => setFormulir({ menu: m, kode: m.kodeMenu })}>
                  <IkonUbah />
                  Ubah
                </Button>
                {!m.pernahDijual && (
                  <Button variant="dangerGhost" size="icon" aria-label={`Hapus ${m.namaMenu}`} onClick={() => hapus(m)}>
                    <IkonHapus />
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal
        buka={formulir !== undefined}
        onTutup={() => setFormulir(undefined)}
        judul={formulir?.menu ? `Ubah ${formulir.menu.namaMenu}` : 'Tambah menu'}
        labelKirim={formulir?.menu ? 'Simpan' : 'Tambah'}
        onKirim={simpan}
      >
        <PilihGambar awal={formulir?.menu?.gambar} />
        <div className="grid grid-2">
          <Isian name="kodeMenu" label="Kode" defaultValue={formulir?.kode} maxLength={20} readOnly={!!formulir?.menu} />
          <IsianPilihan name="namaKategori" label="Kategori" defaultValue={formulir?.menu?.namaKategori}>
            {kategori?.map(({ namaKategori }) => <option key={namaKategori}>{namaKategori}</option>)}
          </IsianPilihan>
        </div>
        <Isian name="namaMenu" label="Nama menu" defaultValue={formulir?.menu?.namaMenu} maxLength={100} placeholder="Sate" />
        <IsianHarga jualAwal={formulir?.menu?.hargaJual} beliAwal={formulir?.menu?.hargaBeli} />
      </Modal>
    </>
  );
}

/** Harga jual dan setor, dengan pratinjau untung per porsi yang ikut berubah saat diketik. */
function IsianHarga({ jualAwal, beliAwal }: { jualAwal?: number; beliAwal?: number }) {
  const [jual, setJual] = useState(String(jualAwal ?? ''));
  const [beli, setBeli] = useState(String(beliAwal ?? ''));
  const untung = Number(jual) - Number(beli);
  const sifat = { type: 'number', prefix: 'Rp', min: 0, step: 500, inputMode: 'numeric' } as const;
  return (
    <>
      <div className="grid grid-2">
        <Isian name="hargaJual" label="Harga jual" placeholder="3000" defaultValue={jualAwal} onChange={(e) => setJual(e.target.value)} {...sifat} />
        <Isian name="hargaBeli" label="Setor ke pusat" placeholder="2000" defaultValue={beliAwal} onChange={(e) => setBeli(e.target.value)} {...sifat} />
      </div>
      <div className="untung-preview" aria-live="polite">
        {jual !== '' && beli !== '' && (untung < 0 ? (
          <span className="neg">Harga jual lebih kecil dari setor</span>
        ) : (
          <>
            Untung <strong className="ok">{rupiah(untung)}</strong> / porsi
          </>
        ))}
      </div>
    </>
  );
}
