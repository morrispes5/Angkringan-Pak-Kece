import { useMemo, useState, type KeyboardEvent, type SubmitEvent } from 'react';
import { IkonHapus, IkonPeringatan, IkonSimpan } from '@/components/ikon';
import { KesalahanIsian } from '@/components/isian';
import { konfirmasi } from '@/components/konfirmasi';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import { api, pesanGalat } from '@/lib/api';
import { cn } from '@/lib/cn';
import { angka, rupiah } from '@/lib/format';
import { GalatApi } from '@/lib/galat-api';
import { tanggalHari } from '../../../shared/domain/tanggal';
import type { CatatanHarian } from '../../../shared/kontrak/jawaban';
import {
  berubah, hitungFormulir, isiAwal, periksaIsian, susunKiriman, ubahPorsi, type IsiFormulir, type Kesalahan,
} from './isian-catatan';
import { JagaIsian } from './jaga-isian';
import { KartuMenu } from './kartu-menu';
import { RincianHasil } from './rincian-hasil';
import { BagianUang } from './uang';

interface PropertiFormulir {
  catatan: CatatanHarian;
  onTersimpan: (catatan: CatatanHarian) => void;
  onMuatUlang: () => void;
  onKesalahanTanggal: (salah: boolean) => void;
}

/** Dibuat ulang dari awal setiap kali catatannya berganti, jadi isi awalnya cukup dibaca sekali. */
export function FormulirCatatan({ catatan, onTersimpan, onMuatUlang, onKesalahanTanggal }: PropertiFormulir) {
  const awal = useMemo(() => isiAwal(catatan), [catatan]);
  const [isi, setIsi] = useState(awal);
  const [kesalahan, setKesalahan] = useState<Kesalahan>({});
  const [menyimpan, setMenyimpan] = useState(false);
  /** Diisi saat jawaban server tidak sampai. Isian tetap ada dan boleh dikirim ulang. */
  const [putus, setPutus] = useState('');
  const hitungan = useMemo(() => hitungFormulir(catatan.items, isi), [catatan.items, isi]);
  const { ringkasan, libur, adaLebih, adaBelum } = hitungan;

  function ubah(kolom: string, perubahan: (lama: IsiFormulir) => IsiFormulir) {
    // Tanda salah hilang begitu kotaknya diperbaiki.
    if (kolom in kesalahan) setKesalahan(Object.fromEntries(Object.entries(kesalahan).filter(([k]) => k !== kolom)));
    setIsi(perubahan);
  }

  function tandai(baru: Kesalahan) {
    setKesalahan(baru);
    const [pertama] = Object.keys(baru);
    const kotak = document.getElementById(pertama ?? '') ?? document.getElementById(`f-${pertama}`);
    kotak?.scrollIntoView({ block: 'center' });
    kotak?.focus({ preventScroll: true });
  }

  async function simpan(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const kurang = periksaIsian(hitungan, isi);
    if (Object.keys(kurang).length > 0) {
      tandai(kurang);
      toast(Object.values(kurang)[0] ?? '', 'warning');
      return;
    }

    const { kiriman, kolomFormulir } = susunKiriman(catatan, isi);
    setMenyimpan(true);
    setPutus('');
    setKesalahan({});
    onKesalahanTanggal(false);
    try {
      const hasil = await api.put<CatatanHarian>('/api/harian', kiriman);
      toast(`Untung bersih ${rupiah(hasil.ringkasan.untungBersih)}.`, 'success', { judul: 'Tersimpan' });
      onTersimpan(hasil);
    } catch (galat) {
      setMenyimpan(false);
      const pesan = pesanGalat(galat);
      if (!(galat instanceof GalatApi) || galat.status === 0 || galat.status >= 500) {
        setPutus(`${pesan} Isian masih ada di sini.`);
        return;
      }
      if (galat.status === 409) {
        await tanyaMuatTerbaru(pesan);
        return;
      }
      toast(pesan, 'error');
      onKesalahanTanggal('tanggal' in galat.kesalahan);
      tandai(kolomFormulir(galat.kesalahan));
    }
  }

  async function tanyaMuatTerbaru(pesan: string) {
    const setuju = await konfirmasi({
      judul: 'Catatan sudah berubah',
      pesan: `${pesan} Isian di layar ini akan diganti.`,
      labelYa: 'Muat isi terbaru',
      bahaya: false,
    });
    if (setuju) onMuatUlang();
  }

  async function hapus() {
    const setuju = await konfirmasi({
      judul: 'Hapus catatan hari ini?', pesan: tanggalHari(catatan.tanggal), labelYa: 'Hapus',
    });
    if (!setuju) return;
    try {
      await api.hapus(`/api/harian?tanggal=${catatan.tanggal}`);
      toast('Catatan dihapus.');
      onMuatUlang();
    } catch (galat) {
      toast(pesanGalat(galat), 'error');
    }
  }

  /** Enter pindah ke kotak berikutnya, bukan langsung menyimpan. */
  function pindahKotak(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    const semua = [...e.currentTarget.querySelectorAll('input')];
    semua[semua.indexOf(e.target) + 1]?.focus();
  }

  return (
    <>
      {/* Di luar formulir, supaya tombol di pertanyaannya tidak pernah ikut menyimpan. */}
      <JagaIsian tertunda={berubah(awal, isi)} />
      <form className="catat" noValidate onSubmit={simpan} onKeyDown={pindahKotak}>
        {/* Dikunci selama menyimpan supaya ketikan baru tidak tertimpa jawaban server. */}
        <fieldset className="contents" disabled={menyimpan}>
          <div className="menu-grid">
            {catatan.items.map((m) => (
              <KartuMenu
                key={m.kodeMenu}
                menu={m}
                porsi={isi.porsi[m.kodeMenu] ?? { bawa: '', sisa: '' }}
                hitungan={hitungan.menu[m.kodeMenu] ?? { keadaan: 'kosong', laku: 0, untung: 0 }}
                kesalahan={kesalahan}
                onUbah={(kolom, nilai) =>
                  ubah(`${kolom}:${m.kodeMenu}`, (lama) => ubahPorsi(awal, lama, m.kodeMenu, kolom, nilai))}
              />
            ))}
          </div>
          <KesalahanIsian value={kesalahan}>
            <BagianUang
              isi={isi}
              ringkasan={ringkasan}
              onUbah={(kolom, perubahan) => ubah(kolom, (lama) => ({ ...lama, ...perubahan }))}
            />
          </KesalahanIsian>
        </fieldset>
        <RincianHasil ringkasan={ringkasan} />

        <div className="sumbar">
          <div className="sumbar-nums">
            <Angka label="Bawa" nilai={angka(ringkasan.bawa)} />
            <Angka label="Sisa dibalikin" nilai={angka(ringkasan.sisa)} />
            <Angka label="Laku" nilai={angka(ringkasan.laku)} />
            <Angka label="Setor ke pusat" nilai={rupiah(ringkasan.setor)} />
            <div className="big">
              <span>{libur ? 'Libur, upah tidak dihitung' : adaBelum ? 'Sisa belum lengkap' : 'Untung bersih'}</span>
              <strong className={cn(ringkasan.untungBersih < 0 && 'neg')}>{rupiah(ringkasan.untungBersih)}</strong>
            </div>
          </div>
          <div className="sumbar-actions">
            {catatan.sudahDicatat && (
              <Button variant="dangerGhost" title="Hapus catatan hari ini" disabled={menyimpan} onClick={hapus}>
                <IkonHapus />
                <span className="sr-only">Hapus</span>
              </Button>
            )}
            <Button
              type="submit"
              size="lg"
              disabled={adaLebih || libur || menyimpan}
              title={libur ? 'Isi bawa dulu. Kalau hari ini libur, tidak perlu disimpan.' : undefined}
            >
              {menyimpan ? 'Menyimpan...' : (
                <>
                  <IkonSimpan />
                  {putus ? 'Coba lagi' : 'Simpan'}
                </>
              )}
            </Button>
          </div>
          {putus && (
            <p className="sumbar-pesan" role="alert">
              <IkonPeringatan />
              {putus}
            </p>
          )}
        </div>
      </form>
    </>
  );
}

function Angka({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{nilai}</strong>
    </div>
  );
}
