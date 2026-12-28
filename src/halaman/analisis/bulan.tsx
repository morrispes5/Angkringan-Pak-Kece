import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Grafik } from '@/components/grafik';
import { IkonCatat } from '@/components/ikon';
import { GagalMuat, Memuat } from '@/components/keadaan';
import { TombolUnduh } from '@/components/tombol-unduh';
import { Button } from '@/components/ui/button';
import { Card, CardHead } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { angka, rupiah, rupiahRingkas } from '@/lib/format';
import { useData } from '@/lib/pakai-data';
import { bagiBulat } from '../../../shared/domain/pembulatan';
import type { AnalisisBulan } from '../../../shared/kontrak/jawaban';
import { BatangDatar, BatangMenu, persenTeks } from './batang';
import { TabelHarian } from './tabel-harian';
import { UangKeluar } from './uang-keluar';

/** `onTampil` dipanggil setiap kali rinciannya selesai digambar. */
export function HasilBulan({ bulan, onTampil }: { bulan: string; onTampil: (atas: HTMLElement | null) => void }) {
  const { data, galat } = useData<AnalisisBulan>(`/api/analisis/bulan?bulan=${bulan}`);
  const atas = useRef<HTMLElement>(null);

  useEffect(() => {
    if (data) onTampil(atas.current);
  }, [data, onTampil]);

  if (galat) return <GagalMuat pesan={galat} />;
  if (!data) return <Memuat />;
  return (
    <>
      <header className="section-head" ref={atas}>
        <div>
          <p className="eyebrow">Rincian per hari</p>
          <h2>{data.label}</h2>
        </div>
        {data.hariJualan > 0 && <TombolUnduh alamat={`/api/analisis/csv?bulan=${bulan}`} />}
      </header>
      {data.hariJualan > 0 ? <IsiBulan data={data} /> : (
        <Card>
          <div className="empty-mini">
            Belum ada catatan jualan di {data.label}.
            <br />
            <Button asChild className="mt">
              <Link to="/catat">
                <IkonCatat />
                Catat jualan
              </Link>
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}

function IsiBulan({ data: d }: { data: AnalisisBulan }) {
  const { total: t, hariTerbaik: terbaik, hariTerendah: terendah } = d;
  const [namaBulan = ''] = d.label.split(' ');
  const polaTertinggi = Math.max(1, ...d.polaHari.map((p) => p.rataRataUntung));
  return (
    <>
      <section className="stat-row stat-row-4">
        <div className="stat stat-main">
          <span className="stat-label">Untung bersih</span>
          <strong className={cn('stat-value', t.untungBersih < 0 && 'neg')}>{rupiah(t.untungBersih)}</strong>
          <span className="stat-sub"><DariBulanLalu sekarang={t.untungBersih} lalu={d.bulanLalu.untungBersih} /></span>
        </div>
        <div className="stat">
          <span className="stat-label">Rata-rata sehari</span>
          <strong className="stat-value">{rupiah(d.rataRataUntung)}</strong>
          <span className="stat-sub">per hari jualan</span>
        </div>
        <div className="stat">
          <span className="stat-label">Hari jualan</span>
          <strong className="stat-value">{d.hariJualan} hari</strong>
          <span className="stat-sub">{d.hariLibur > 0 ? `${d.hariLibur} hari libur` : 'tidak ada libur'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Hari terbaik</span>
          <strong className="stat-value">{terbaik ? rupiah(terbaik.ringkasan.untungBersih) : '-'}</strong>
          <span className="stat-sub">{terbaik && `${terbaik.hari}, ${terbaik.tanggalKe} ${namaBulan}`}</span>
        </div>
      </section>

      <Card>
        <CardHead>
          <h2>Untung tiap hari</h2>
          <span className="legend">
            <i className="lg lg-jual" />jualan <i className="lg lg-libur" />libur
          </span>
        </CardHead>
        <div className="chart-box">
          <Grafik
            judul={`Untung bersih tiap hari ${d.label}`}
            tinggi={230}
            tampilNilai={false}
            data={d.hari.map((h) => {
              const jualan = h.status === 'JUALAN';
              return {
                label: String(h.tanggalKe),
                sublabel: h.hari.slice(0, 3),
                nilai: jualan ? h.ringkasan.untungBersih : 0,
                sorot: h.tanggal === terbaik?.tanggal,
                judul: `${h.hari}, ${h.tanggalKe}`,
                keterangan: jualan ? rupiah(h.ringkasan.untungBersih) : h.status === 'LIBUR' ? 'Libur' : 'Belum ada catatan',
              };
            })}
          />
        </div>
      </Card>

      <TabelHarian data={d} />
      <UangKeluar data={d} />

      <div className="grid grid-2">
        <Card>
          <CardHead>
            <h2>Menu bulan ini</h2>
          </CardHead>
          <BatangMenu daftar={d.perMenu} keterangan={(m) => `${persenTeks(m.persenLaku)} · ±${angka(m.rataRataLaku)}/hari`} />
          {d.perMenu.some((m) => m.bawa > 0) && (
            <div className="table-wrap mt">
              <table className="table sheet">
                <thead>
                  <tr>
                    <th>Menu</th>
                    <th className="r">Bawa</th>
                    <th className="r">Laku</th>
                    <th className="r">Terjual</th>
                    <th className="r">Untung</th>
                  </tr>
                </thead>
                <tbody>
                  {d.perMenu.filter((m) => m.bawa > 0).map((m) => (
                    <tr key={m.kodeMenu}>
                      <td>{m.namaMenu}</td>
                      <td className="r num">{angka(m.bawa)}</td>
                      <td className="r num">{angka(m.laku)}</td>
                      <td className="r num">{persenTeks(m.persenTerjual)}</td>
                      <td className="r num strong">{rupiah(m.untung)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card>
          <CardHead>
            <h2>Hari paling ramai</h2>
            <span className="muted small">rata-rata untung</span>
          </CardHead>
          <ul className="hbars">
            {d.polaHari.map(({ hari, jumlahHari, rataRataUntung }) => (
              <BatangDatar
                key={hari}
                nama={hari}
                panjang={jumlahHari > 0 ? Math.max(2, (rataRataUntung / polaTertinggi) * 100) : 0}
                teratas={jumlahHari > 0 && rataRataUntung === polaTertinggi}
                nilai={jumlahHari > 0 ? rupiahRingkas(rataRataUntung) : '-'}
                keterangan={`${jumlahHari}× jualan`}
              />
            ))}
          </ul>
          {terendah && (
            <p className="muted small mt">
              Paling sepi: {terendah.hari} {terendah.tanggalKe} {namaBulan}, untung {rupiah(terendah.ringkasan.untungBersih)}.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}

/** Misalnya "▼ Rp77.500 (−3%) vs bulan lalu". Bila bulan lalu 0, tempatnya tetap ada supaya kartunya sama tinggi. */
function DariBulanLalu({ sekarang, lalu }: { sekarang: number; lalu: number }) {
  if (lalu === 0) return <>&nbsp;</>;
  const selisih = sekarang - lalu;
  const naik = selisih >= 0;
  const persen = Math.abs(bagiBulat(selisih * 100, Math.abs(lalu)));
  return (
    <span className={cn('delta', naik ? 'up' : 'down')}>
      {naik ? '▲' : '▼'} {rupiah(Math.abs(selisih))} ({naik ? '+' : '−'}{persen}%) vs bulan lalu
    </span>
  );
}
