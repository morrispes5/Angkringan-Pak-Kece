import { describe, expect, it } from 'vitest';
import { bagiBulat, persen } from '../../shared/domain/pembulatan';

describe('bagiBulat', () => {
  it.each([
    [5, 2, 3],
    [-5, 2, -3],
    [-1, 2, -1],
    [7, 3, 2],
    [-7, 3, -2],
    [8, 3, 3],
    [-8, 3, -3],
    [70_000, 3, 23_333],
    [2_864_000, 26, 110_154],
    [12, 4, 3],
  ])('%d dibagi %d menjadi %d', (nilai, pembagi, hasil) => {
    expect(bagiBulat(nilai, pembagi)).toBe(hasil);
  });

  it('menghasilkan 0, bukan -0 atau NaN', () => {
    expect(bagiBulat(-1, 3)).toBe(0);
    expect(bagiBulat(0, 5)).toBe(0);
    expect(bagiBulat(50_000, 0)).toBe(0);
  });
});

describe('persen', () => {
  it.each([
    [65, 80, 81.3],
    [1, 3, 33.3],
    [2, 3, 66.7],
    [40, 40, 100],
    [0, 40, 0],
    [0, 0, 0],
    // Tepat setengah. Hitungan desimal biasa bisa membulatkannya ke bawah.
    [201, 2000, 10.1],
  ])('%d dari %d menjadi %d persen', (bagian, total, hasil) => {
    expect(persen(bagian, total)).toBe(hasil);
  });
});
