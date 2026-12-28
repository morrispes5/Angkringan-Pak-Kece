import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { IkonCek, IkonKalender, IkonKanan, IkonKiri } from '@/components/ikon';
import { GagalMuat, Kosong, Memuat } from '@/components/keadaan';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { adaIsianTertunda } from '@/lib/isian-tertunda';
import { useData } from '@/lib/pakai-data';
import { useSesi } from '@/lib/sesi';
import { hariIni, tambahHari, tanggalHari, tanggalSah } from '../../../shared/domain/tanggal';
import type { CatatanHarian } from '../../../shared/kontrak/jawaban';
import { FormulirCatatan } from './formulir';

export function Catat() {
  const { cabang } = useSesi();
  const [parameter, setParameter] = useSearchParams();
  const sekarang = hariIni();
  /**
   * Tanggal bawaan dikunci saat halaman dibuka, supaya formulir tidak berganti ke hari baru lewat tengah malam.
   * Diperbarui saat menu Catat Harian ditekan lagi, kecuali masih ada isian yang belum disimpan.
   */
  const { key } = useLocation();
  const [dibuka, setDibuka] = useState({ key, hari: sekarang });
  if (dibuka.key !== key) setDibuka({ key, hari: adaIsianTertunda() ? dibuka.hari : sekarang });
  const diminta = parameter.get('tanggal') ?? '';
  const bisaDibuka = (tanggal: string) => tanggalSah(tanggal) && tanggal <= sekarang;
  const tanggal = bisaDibuka(diminta) ? diminta : dibuka.hari;
  const { data: catatan, galat, muatUlang, gantiData } = useData<CatatanHarian>(`/api/harian?tanggal=${tanggal}`);
  /** Tanggal yang ditolak server, misalnya karena jam perangkat lebih cepat sehari. */
  const [ditolak, setDitolak] = useState('');

  function buka(tujuan: string) {
    if (bisaDibuka(tujuan)) setParameter({ tanggal: tujuan }, { replace: true });
  }

  return (
    <>
      <KepalaHalaman judul="Catat Harian" atas={cabang?.namaCabang}>
        <div className="date-nav">
          <button type="button" className="icon-btn" aria-label="Hari sebelumnya" onClick={() => buka(tambahHari(tanggal, -1))}>
            <IkonKiri />
          </button>
          <label className={cn('date-pick', ditolak === tanggal && 'is-invalid')}>
            <IkonKalender />
            <span>{tanggalHari(tanggal)}</span>
            <input
              type="date"
              aria-label="Pilih tanggal"
              value={tanggal}
              max={sekarang}
              aria-invalid={ditolak === tanggal || undefined}
              onChange={(e) => buka(e.target.value)}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker();
                } catch {
                  // Peramban lama membuka pemilih tanggalnya sendiri.
                }
              }}
            />
          </label>
          <button
            type="button"
            className="icon-btn"
            aria-label="Hari berikutnya"
            disabled={tanggal >= sekarang}
            onClick={() => buka(tambahHari(tanggal, 1))}
          >
            <IkonKanan />
          </button>
          {catatan && (
            <span className={cn('badge', catatan.sudahDicatat ? 'badge-ok' : 'badge-soft')}>
              {catatan.sudahDicatat ? (
                <>
                  <IkonCek />
                  Tersimpan
                </>
              ) : 'Belum dicatat'}
            </span>
          )}
        </div>
      </KepalaHalaman>

      {galat ? <GagalMuat pesan={galat} /> : !catatan ? <Memuat /> : (
        <>
          {catatan.items.length === 0 && (
            <Kosong
              judul="Belum ada menu"
              aksi={(
                <Button asChild>
                  <Link to="/data/menu">Tambah menu</Link>
                </Button>
              )}
            />
          )}
          <FormulirCatatan
            key={`${catatan.tanggal} ${catatan.diubahPada}`}
            catatan={catatan}
            onTersimpan={gantiData}
            onMuatUlang={muatUlang}
            onKesalahanTanggal={(salah) => setDitolak(salah ? tanggal : '')}
          />
        </>
      )}
    </>
  );
}
