import { describe, expect, it } from 'vitest';
import { tulisCsv } from '../../server/layanan/csv';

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

  it('teks yang akan diubah Excel menjadi tanggal atau angka tetap menjadi teks', () => {
    expect(['10-12', '1/2', '007', '1.000', '2 bungkus', '2-8 Nov 2026'].map(sel))
      .toEqual(["'10-12", "'1/2", "'007", "'1.000", '2 bungkus', '2-8 Nov 2026']);
  });

  it('tanda baca panjang diganti yang biasa', () => {
    expect(sel('26 Okt – 1 Nov × 2 − 1 ’a’')).toBe("26 Okt - 1 Nov x 2 - 1 'a'");
  });
});
