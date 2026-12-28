import { expect, it } from 'vitest';
import { rupiah, rupiahRingkas } from '../../src/lib/format';

it('rupiah', () => {
  expect([rupiah(1_250_000), rupiah(-5000), rupiah(0)]).toEqual(['Rp1.250.000', '-Rp5.000', 'Rp0']);
});

it('rupiahRingkas untuk label grafik', () => {
  expect([1_250_000, 2_864_000, 28_000, 98_500, -2500, 999, 0].map(rupiahRingkas))
    .toEqual(['1,25 jt', '2,86 jt', '28 rb', '99 rb', '-3 rb', '999', '0']);
});
