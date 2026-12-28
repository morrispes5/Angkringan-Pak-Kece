// Ratusan simpanan, koreksi, penghapusan, dan perubahan harga secara acak di dua cabang. Hasil aplikasi dicocokkan dengan
// model yang sengaja dihitung dengan cara lain: semua catatan disimpan di memori, lalu dijumlahkan satu per satu.
// Acakannya memakai benih tetap, jadi kegagalan selalu bisa diulang.
import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { menu } from '../../server/db/skema';
import { analisisBulan } from '../../server/layanan/analisis';
import { cabangAktif } from '../../server/layanan/cabang';
import { ambilCatatan, hapusCatatanHari } from '../../server/layanan/catatan';
import { buatRekap } from '../../server/layanan/rekap';
import { unduhRekap } from '../../server/layanan/unduhan';
import { PERIODE } from '../../shared/domain/periode';
import { tambahHari } from '../../shared/domain/tanggal';
import { bacaCsv } from '../baca-csv';
import { db, isiDataDasar, NASI, SATE, simpan } from './alat';

interface Hari {
  menu: { kode: string; bawa: number; sisa: number; jual: number; setor: number }[];
  upah: number;
  lain: number[];
  qris: number | null;
  tunai: number | null;
  versi: string | null;
}

const AWAL = '2025-11-20';
const HARI_INI = '2026-12-28';

function hitung(daftar: Hari[]) {
  const jumlah = (nilai: (h: Hari) => number) => daftar.reduce((total, h) => total + nilai(h), 0);
  const perMenu = (nilai: (m: Hari['menu'][number]) => number) => (h: Hari) => h.menu.reduce((total, m) => total + nilai(m), 0);
  const omzetHari = perMenu((m) => (m.bawa - m.sisa) * m.jual);
  const omzet = jumlah(omzetHari);
  const setor = jumlah(perMenu((m) => (m.bawa - m.sisa) * m.setor));
  const upah = jumlah((h) => h.upah);
  const pengeluaranLain = jumlah((h) => h.lain.reduce((a, b) => a + b, 0));
  const dicek = daftar.filter((h) => h.qris !== null && h.tunai !== null);
  return {
    hariDicatat: daftar.length, omzet, setor, upah, pengeluaranLain, untungBersih: omzet - setor - upah - pengeluaranLain,
    laku: jumlah(perMenu((m) => m.bawa - m.sisa)), uangMasuk: jumlah((h) => (h.qris ?? 0) + (h.tunai ?? 0)),
    selisihKas: dicek.length ? dicek.reduce((total, h) => total + (h.qris ?? 0) + (h.tunai ?? 0) - omzetHari(h), 0) : null,
    hariBelumDiperiksa: daftar.length - dicek.length,
  };
}

it.each([1, 7, 42])('simulasi acak benih %i sama dengan model', async (benih) => {
  let angka = benih;
  const acak = (dari: number, sampai: number) => {
    angka = (angka * 1103515245 + 12345) % 2147483648;
    return dari + Math.floor((angka / 2147483648) * (sampai - dari + 1));
  };
  await isiDataDasar();
  const cabang = { ARP: await cabangAktif(db, 'ARP'), BSD: await cabangAktif(db, 'BSD') };
  const harga: Record<string, [number, number]> = { [SATE]: [3000, 2000], [NASI]: [5000, 3500] };
  const model = { ARP: new Map<string, Hari>(), BSD: new Map<string, Hari>() };

  for (let i = 0; i < 150; i++) {
    const kode = acak(0, 1) ? 'ARP' : 'BSD';
    const tanggal = tambahHari(AWAL, acak(0, 60));
    const lama = model[kode].get(tanggal);
    const tindakan = acak(1, 100);
    if (tindakan <= 10) {
      const kodeMenu = acak(0, 1) ? SATE : NASI;
      const setor = acak(1, 8) * 500;
      const jual = setor + acak(0, 4) * 500;
      harga[kodeMenu] = [jual, setor];
      await db.update(menu).set({ hargaJual: jual, hargaBeli: setor }).where(eq(menu.kodeMenu, kodeMenu));
      continue;
    }
    if (tindakan <= 20 && lama) {
      await hapusCatatanHari(db, cabang[kode], tanggal);
      model[kode].delete(tanggal);
      continue;
    }
    const dipilih = [[SATE], [NASI], [SATE, NASI]][acak(0, 2)] ?? [];
    const hari: Hari = {
      menu: dipilih.map((kodeMenu) => {
        const bawa = acak(1, 60);
        // Koreksi memakai harga lama. Menu yang baru ditambahkan memakai harga saat ini.
        const tercatat = lama?.menu.find((m) => m.kode === kodeMenu);
        const [jual, setor] = tercatat ? [tercatat.jual, tercatat.setor] : harga[kodeMenu] ?? [0, 0];
        return { kode: kodeMenu, bawa, sisa: acak(0, bawa), jual, setor };
      }),
      upah: acak(0, 2) * 25_000,
      lain: Array.from({ length: acak(0, 3) }, () => acak(1, 9) * 1000),
      qris: acak(0, 3) ? acak(0, 200) * 500 : null,
      tunai: acak(0, 3) ? acak(0, 200) * 500 : null,
      versi: null,
    };
    const hasil = await simpan({
      tanggal, diubahPada: lama?.versi ?? null, upahHarian: hari.upah, uangQris: hari.qris, uangTunai: hari.tunai,
      items: hari.menu.map(({ kode: kodeMenu, bawa, sisa }) => ({ kodeMenu, bawa, sisa })),
      pengeluaranLain: hari.lain.map((nominal, n) => ({ keterangan: `Biaya ${n}`, nominal })),
    }, { kodeCabang: kode });
    model[kode].set(tanggal, { ...hari, versi: hasil.diubahPada });
  }

  for (const kode of ['ARP', 'BSD'] as const) {
    const dalam = (dari: string, sampai: string) => [...model[kode]].filter(([t]) => t >= dari && t <= sampai).map(([, h]) => h);
    for (const [tanggal, hari] of model[kode]) {
      expect((await ambilCatatan(db, cabang[kode], tanggal)).ringkasan, `${kode} ${tanggal}`).toMatchObject(hitung([hari]));
    }
    for (const periode of PERIODE) {
      const [dari, sampai] = ['2025-11-25', '2026-01-10'];
      const rekap = await buatRekap(db, cabang[kode], { periode, dari, sampai }, HARI_INI);
      expect(rekap.total, `${kode} ${periode}`).toMatchObject(hitung(dalam(dari, sampai)));
      for (const b of rekap.baris) expect(b.ringkasan, `${kode} ${b.label}`).toMatchObject(hitung(dalam(b.mulai, b.akhir)));
      const csv = bacaCsv((await unduhRekap(db, cabang[kode], { periode, dari, sampai })).isi);
      expect(csv.kepala.Pemeriksaan).toMatch(/^SEMUA COCOK/);
      expect(csv.hasil['UNTUNG BERSIH']).toBe(String(hitung(dalam(dari, sampai)).untungBersih));
    }
    expect((await analisisBulan(db, cabang[kode], '2025-12')).total).toMatchObject(hitung(dalam('2025-12-01', '2025-12-31')));
  }
});
