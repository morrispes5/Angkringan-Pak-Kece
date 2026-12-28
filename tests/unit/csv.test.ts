import { describe, expect, it } from 'vitest';
import { csvRekap, tandaBiasa, tulisCsv } from '../../server/layanan/csv';
import { jumlahkan, ringkasanHari } from '../../shared/domain/hitung';

describe('tulisCsv', () => {
  it('diawali BOM dan sep=;, dengan akhir baris CRLF', () => {
    expect(tulisCsv([['A', 'B'], [1, 'x']])).toBe('\uFEFFsep=;\r\nA;B\r\n1;x\r\n');
  });

  const sel = (nilai: string | number | null) => tulisCsv([[nilai]]).split('\r\n')[1];

  it('angka ditulis polos, dan kosong berbeda dari 0', () => {
    expect([sel(1_250_000), sel(-2000), sel(0), sel(null)]).toEqual(['1250000', '-2000', '0', '']);
  });

  it('teks yang bisa dibaca sebagai rumus diberi tanda kutip tunggal', () => {
    expect(['=1+1', '+62', '-5', '@A1', '\t=1', 'Arang'].map(sel))
      .toEqual(["'=1+1", "'+62", "'-5", "'@A1", "'\t=1", 'Arang']);
  });

  it('pemisah dan tanda kutip di dalam teks dibungkus', () => {
    expect([sel('es; arang'), sel('plastik "besar"'), sel('a\r\nb'.replace('\r', ''))])
      .toEqual(['"es; arang"', '"plastik ""besar"""', '"a\nb"']);
    expect(sel('=HYPERLINK("x";"y")')).toBe(`"'=HYPERLINK(""x"";""y"")"`);
  });
});

it('csvRekap: urutan kolom, tanda hubung biasa, baris TOTAL, dan nama berkas', () => {
  const ringkasan = ringkasanHari({
    bawa: 65, sisa: 15, laku: 50, omzet: 190_000, setor: 130_000, upah: 25_000, pengeluaranLain: 7000,
    uangQris: null, uangTunai: 120_000,
  });
  const { nama, isi } = csvRekap({
    periode: 'mingguan', dari: '2026-11-01', sampai: '2026-11-30',
    cabang: { kodeCabang: 'ARP', namaCabang: 'Cabang Arya Putra', alamat: '', upahHarian: 0, jumlahHari: 1 },
    baris: [{ label: '23–29 Nov 2026', mulai: '2026-11-23', akhir: '2026-11-29', ringkasan: jumlahkan([ringkasan]) }],
    total: jumlahkan([ringkasan]), perMenu: [],
  });
  expect(nama).toBe('rekap-mingguan-arp-2026-11-01_sd_2026-11-30.csv');
  expect(isi.split('\r\n').slice(1)).toEqual([
    'Periode;Mulai;Akhir;Hari dicatat;Bawa;Laku;Sisa;Omzet;Setor ke pusat;Untung barang;Uang QRIS;Uang tunai;Uang masuk;Selisih kas;Upah;Pengeluaran lain;Untung bersih',
    '23-29 Nov 2026;2026-11-23;2026-11-29;1;65;50;15;190000;130000;60000;;120000;120000;;25000;7000;28000',
    'TOTAL;2026-11-01;2026-11-30;1;65;50;15;190000;130000;60000;;120000;120000;;25000;7000;28000',
    '',
  ]);
  expect(tandaBiasa('26 Okt – 1 Nov 2026')).toBe('26 Okt - 1 Nov 2026');
});
