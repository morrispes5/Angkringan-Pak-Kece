import { useState } from 'react';
import { GAMBAR_MENU, GambarMenu } from '@/components/gambar-menu';
import { IkonCek, IkonHapus, IkonKalender, IkonLembar, IkonSimpan, IkonTambah, IkonUbah } from '@/components/ikon';
import { Isian, IsianPilihan } from '@/components/isian';
import { GagalMuat, Kosong, Memuat } from '@/components/keadaan';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { konfirmasi } from '@/components/konfirmasi';
import { Modal } from '@/components/modal';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import { Card, CardHead } from '@/components/ui/card';
import { GalatApi } from '@/lib/galat-api';

/** Hanya tersedia saat pengembangan, di /komponen. Dipakai untuk memeriksa tampilan dan perilaku komponen dasar. */
export function ContohKomponen() {
  const [modal, setModal] = useState(false);
  const [jawaban, setJawaban] = useState('');

  function kirim(isian: FormData) {
    const nama = String(isian.get('namaMenu')).trim();
    if (!nama) throw new GalatApi(400, 'Validasi gagal', { namaMenu: 'Nama menu wajib diisi' });
    if (nama === 'bentrok') throw new GalatApi(409, 'Contoh pesan bentrok dari server.');
    toast(`Menu ${nama} ditambahkan.`);
  }

  return (
    <>
      <KepalaHalaman judul="Contoh komponen" atas="Hanya untuk pengembangan">
        <Button onClick={() => setModal(true)}>
          <IkonTambah />
          Tambah menu
        </Button>
      </KepalaHalaman>

      <Card>
        <CardHead>
          <h2>Tombol</h2>
        </CardHead>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">
            <IkonSimpan />
            Simpan
          </Button>
          <Button variant="ghost">Batal</Button>
          <Button variant="danger">Hapus</Button>
          <Button variant="unduh">
            <IkonLembar />
            Unduh CSV
          </Button>
          <Button variant="ghost" size="sm">
            <IkonUbah />
            Ubah
          </Button>
          <Button variant="dangerGhost" size="icon" aria-label="Hapus contoh">
            <IkonHapus />
          </Button>
          <button type="button" className="icon-btn" aria-label="Buka kalender">
            <IkonKalender />
          </button>
          <Button disabled>Mati</Button>
          <span className="badge badge-ok">
            <IkonCek />
            Tersimpan
          </span>
          <span className="badge badge-soft">Belum dicatat</span>
        </div>
      </Card>

      <Card>
        <CardHead>
          <h2>Toast dan konfirmasi</h2>
        </CardHead>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="ghost" onClick={() => toast('Catatan disimpan.')}>
            Toast berhasil
          </Button>
          <Button variant="ghost" onClick={() => toast('Catatan tidak tersimpan.', 'error')}>
            Toast gagal
          </Button>
          <Button
            variant="ghost"
            onClick={async () => {
              const setuju = await konfirmasi({ judul: 'Hapus contoh?', pesan: 'Contoh akan dihapus.', labelYa: 'Hapus' });
              setJawaban(setuju ? 'setuju' : 'batal');
            }}
          >
            Konfirmasi
          </Button>
          <output>{jawaban}</output>
        </div>
      </Card>

      <Card>
        <CardHead>
          <h2>Gambar menu</h2>
        </CardHead>
        <div className="flex flex-wrap gap-4">
          {Object.entries(GAMBAR_MENU).map(([kunci, { label }]) => (
            <figure key={kunci} className="w-20 text-center">
              <GambarMenu kunci={kunci} />
              <figcaption className="small muted">{label}</figcaption>
            </figure>
          ))}
        </div>
      </Card>

      <Card>
        <Memuat />
      </Card>
      <Card>
        <Kosong judul="Belum ada menu" aksi={<Button onClick={() => setModal(true)}>Tambah menu</Button>} />
      </Card>
      <GagalMuat pesan="Tidak bisa terhubung ke server." />

      <Modal buka={modal} onTutup={() => setModal(false)} judul="Tambah menu" labelKirim="Tambah" onKirim={kirim}>
        <div className="field">
          <span className="label">Gambar</span>
          <div className="pic-picker">
            {Object.entries(GAMBAR_MENU).map(([kunci, { label }]) => (
              <label key={kunci} title={label}>
                <input type="radio" name="gambar" value={kunci} defaultChecked={kunci === 'lainnya'} aria-label={label} />
                <span>
                  <GambarMenu kunci={kunci} />
                </span>
              </label>
            ))}
          </div>
        </div>
        <div className="grid grid-2">
          <Isian name="kodeMenu" label="Kode" defaultValue="MN-008" />
          <IsianPilihan name="namaKategori" label="Kategori">
            <option>Gorengan &amp; Lainnya</option>
          </IsianPilihan>
        </div>
        <Isian name="namaMenu" label="Nama menu" placeholder="Sate" />
        <div className="grid grid-2">
          <Isian name="hargaJual" label="Harga jual" prefix="Rp" type="number" placeholder="3000" />
          <Isian name="hargaBeli" label="Setor ke pusat" prefix="Rp" type="number" placeholder="2000" />
        </div>
        <p className="untung-preview" />
      </Modal>
    </>
  );
}
