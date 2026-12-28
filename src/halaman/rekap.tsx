import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { GambarMenu } from '@/components/gambar-menu';
import { GagalMuat, Memuat } from '@/components/keadaan';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { TombolUnduh } from '@/components/tombol-unduh';
import { Card, CardHead } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { angka, rupiah } from '@/lib/format';
import { useData } from '@/lib/pakai-data';
import { useSesi } from '@/lib/sesi';
import type { Ringkasan } from '../../shared/domain/hitung';
import { PERIODE, type Periode } from '../../shared/domain/periode';
import { akhirBulan, hariIni, tanggalSah } from '../../shared/domain/tanggal';
import type { HasilPerMenu, Rekap as DataRekap } from '../../shared/kontrak/jawaban';

const LABEL: Record<Periode, { tombol: string; kolom: string }> = {
  harian: { tombol: 'Harian', kolom: 'Tanggal' },
  mingguan: { tombol: 'Mingguan', kolom: 'Minggu' },
  bulanan: { tombol: 'Bulanan', kolom: 'Bulan' },
  tahunan: { tombol: 'Tahunan', kolom: 'Tahun' },
};

interface Pilihan {
  periode: Periode;
  bulan: string;
  tahun: string;
}

/** Diingat selama aplikasi terbuka, supaya kembali dari halaman lain tidak perlu memilih ulang. */
let terakhir: Pilihan | undefined;

function ingat(pilihan: Pilihan): Pilihan {
  terakhir = pilihan;
  return pilihan;
}

function kueri({ periode, bulan, tahun }: Pilihan): string {
  switch (periode) {
    case 'harian':
    case 'mingguan':
      return `periode=${periode}&dari=${bulan}-01&sampai=${akhirBulan(`${bulan}-01`)}`;
    case 'bulanan':
      return `periode=${periode}&dari=${tahun}-01-01&sampai=${tahun}-12-31`;
    case 'tahunan':
      // Rentangnya diisi server, dari tahun catatan pertama sampai tahun ini.
      return `periode=${periode}`;
  }
}

export function Rekap() {
  const { cabang } = useSesi();
  const sekarang = hariIni();
  const [pilihan, setPilihan] = useState<Pilihan>(
    () => terakhir ?? { periode: 'harian', bulan: sekarang.slice(0, 7), tahun: sekarang.slice(0, 4) },
  );
  const { data, galat } = useData<DataRekap>(`/api/rekap?${kueri(pilihan)}`);
  const { periode, bulan, tahun } = pilihan;
  const tahunIni = Number(sekarang.slice(0, 4));

  function pilih(perubahan: Partial<Pilihan>) {
    setPilihan(ingat({ ...pilihan, ...perubahan }));
  }

  return (
    <>
      <KepalaHalaman judul="Rekap Untung" atas={cabang?.namaCabang}>
        <TombolUnduh alamat={`/api/rekap/csv?${kueri(pilihan)}`} />
      </KepalaHalaman>
      <div className="toolbar">
        <div className="segmented" role="tablist">
          {PERIODE.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={p === periode}
              className={cn(p === periode && 'active')}
              onClick={() => pilih({ periode: p })}
            >
              {LABEL[p].tombol}
            </button>
          ))}
        </div>
        {(periode === 'harian' || periode === 'mingguan') && (
          <Input
            type="month"
            className="input-auto"
            aria-label="Pilih bulan"
            value={bulan}
            max={sekarang.slice(0, 7)}
            onChange={(e) => tanggalSah(`${e.target.value}-01`) && pilih({ bulan: e.target.value })}
          />
        )}
        {periode === 'bulanan' && (
          <Select className="input-auto" aria-label="Pilih tahun" value={tahun} onChange={(e) => pilih({ tahun: e.target.value })}>
            {Array.from({ length: 6 }, (_, i) => tahunIni - i).map((t) => <option key={t}>{t}</option>)}
          </Select>
        )}
      </div>
      <div className="stack">
        {galat ? <GagalMuat pesan={galat} /> : !data ? <Memuat /> : <HasilRekap rekap={data} />}
      </div>
    </>
  );
}

const kelasRugi = (nilai: number) => (nilai < 0 ? 'neg' : undefined);

function HasilRekap({ rekap: { periode, baris, total: t, perMenu } }: { rekap: DataRekap }) {
  const pindah = useNavigate();
  const harian = periode === 'harian';
  return (
    <>
      <section className="stat-row stat-row-4">
        <div className="stat stat-main">
          <span className="stat-label">Untung bersih</span>
          <strong className={cn('stat-value', kelasRugi(t.untungBersih))}>{rupiah(t.untungBersih)}</strong>
          <span className="stat-sub">{angka(t.hariDicatat)} hari dicatat</span>
        </div>
        <div className="stat">
          <span className="stat-label">Laku</span>
          <strong className="stat-value">{angka(t.laku)}</strong>
          <span className="stat-sub">dari {angka(t.bawa)} bawa</span>
        </div>
        <div className="stat">
          <span className="stat-label">Sisa dibalikin</span>
          <strong className="stat-value">{angka(t.sisa)}</strong>
          <span className="stat-sub">porsi</span>
        </div>
        <div className="stat">
          <span className="stat-label">Setor ke pusat</span>
          <strong className="stat-value">{rupiah(t.setor)}</strong>
          <span className="stat-sub">
            upah {rupiah(t.upah)} · lain {rupiah(t.pengeluaranLain)}
          </span>
        </div>
      </section>

      <Card>
        <CardHead>
          <h2>Rekap {periode}</h2>
          {t.hariDicatat > 0 && <span className="muted small">{keteranganKas(t)}</span>}
        </CardHead>
        {baris.length === 0 ? <div className="empty-mini">Belum ada catatan di periode ini.</div> : (
          <div className="table-wrap">
            <table className="table sheet">
              <thead>
                <tr>
                  <th className="c">No</th>
                  <th>{LABEL[periode].kolom}</th>
                  {!harian && <th className="r">Hari</th>}
                  <th className="r">Bawa</th>
                  <th className="r">Laku</th>
                  <th className="r">Sisa</th>
                  <th className="r">Setor</th>
                  <th className="r">Untung barang</th>
                  <th className="r">Uang masuk</th>
                  <th className="r">Upah</th>
                  <th className="r" title="Beli es, areng, plastik, dll.">Pengeluaran lain</th>
                  <th className="r">Untung bersih</th>
                </tr>
              </thead>
              <tbody>
                {baris.map(({ label, mulai, ringkasan: r }, i) => (
                  <tr
                    key={mulai}
                    className={cn(r.hariDicatat === 0 && 'dim', harian && 'row-link') || undefined}
                    onClick={harian ? () => pindah(`/catat?tanggal=${mulai}`) : undefined}
                  >
                    <td className="c muted">{i + 1}</td>
                    {/* Tautannya untuk papan ketik. Dengan tetikus dan sentuhan, seluruh baris bisa ditekan. */}
                    <td className="nowrap">{harian ? <Link to={`/catat?tanggal=${mulai}`}>{label}</Link> : label}</td>
                    {!harian && <td className="r num">{angka(r.hariDicatat)}</td>}
                    <td className="r num">{angka(r.bawa)}</td>
                    <td className="r num">{angka(r.laku)}</td>
                    <td className="r num">{angka(r.sisa)}</td>
                    <td className="r num">{rupiah(r.setor)}</td>
                    <td className="r num">{rupiah(r.untungBarang)}</td>
                    <td className="r num">{uangKosong(r) ? <span className="muted">-</span> : rupiah(r.uangMasuk)}</td>
                    <td className="r num">{rupiah(r.upah)}</td>
                    <td className="r num">{r.pengeluaranLain ? rupiah(r.pengeluaranLain) : <span className="muted">-</span>}</td>
                    <td className={cn('r num strong', kelasRugi(r.untungBersih))}>{rupiah(r.untungBersih)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td />
                  <td>TOTAL</td>
                  {!harian && <td className="r num">{angka(t.hariDicatat)}</td>}
                  <td className="r num">{angka(t.bawa)}</td>
                  <td className="r num">{angka(t.laku)}</td>
                  <td className="r num">{angka(t.sisa)}</td>
                  <td className="r num">{rupiah(t.setor)}</td>
                  <td className="r num">{rupiah(t.untungBarang)}</td>
                  <td className="r num">{rupiah(t.uangMasuk)}</td>
                  <td className="r num">{rupiah(t.upah)}</td>
                  <td className="r num">{rupiah(t.pengeluaranLain)}</td>
                  <td className={cn('r num', kelasRugi(t.untungBersih))}>{rupiah(t.untungBersih)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>

      {perMenu.some((m) => m.bawa > 0) && <TabelPerMenu perMenu={perMenu} />}
    </>
  );
}

/** Hari yang dicatat tanpa satu pun uang diisi. Berbeda dari uang masuk 0. */
const uangKosong = (r: Ringkasan) => r.hariDicatat > 0 && r.uangQris === null && r.uangTunai === null;

/** Selisih kas hanya dari hari yang QRIS dan tunainya terisi, jadi jumlah hari yang belum ikut disebut. */
function keteranganKas({ selisihKas, hariBelumDiperiksa }: Ringkasan): string {
  const belum = hariBelumDiperiksa > 0 && `${angka(hariBelumDiperiksa)} hari belum diperiksa`;
  return [selisihKas !== null && `Selisih kas ${rupiah(selisihKas)}`, belum].filter(Boolean).join(' · ');
}

function TabelPerMenu({ perMenu }: { perMenu: HasilPerMenu[] }) {
  return (
    <Card>
      <CardHead>
        <h2>Per menu</h2>
      </CardHead>
      <div className="table-wrap">
        <table className="table sheet">
          <thead>
            <tr>
              <th>Menu</th>
              <th className="r">Harga jual</th>
              <th className="r">Setor / porsi</th>
              <th className="r">Bawa</th>
              <th className="r">Laku</th>
              <th className="r">Sisa</th>
              <th className="r">Total setor</th>
              <th className="r">Total untung</th>
            </tr>
          </thead>
          <tbody>
            {perMenu.map((m) => (
              <tr key={m.kodeMenu} className={m.bawa === 0 ? 'dim' : undefined}>
                <td>
                  <span className="menu-cell">
                    <span className="pic-sm">
                      <GambarMenu kunci={m.gambar} />
                    </span>
                    {m.namaMenu}
                  </span>
                </td>
                <td className="r num">{rupiah(m.hargaJual)}</td>
                <td className="r num">{rupiah(m.hargaBeli)}</td>
                <td className="r num">{angka(m.bawa)}</td>
                <td className="r num">{angka(m.laku)}</td>
                <td className="r num">{angka(m.sisa)}</td>
                <td className="r num">{rupiah(m.setor)}</td>
                <td className="r num strong">{rupiah(m.untung)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
