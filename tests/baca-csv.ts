// Membaca berkas CSV hasil unduhan seperti Excel, untuk tes. Sengaja ditulis terpisah dari kode yang membuatnya.

export type BarisTabel = Record<string, string>;

export interface IsiCsv {
  /** Baris di atas bagian A, misalnya "Cabang: Cabang BSD (BSD)" menjadi { Cabang: 'Cabang BSD (BSD)' }. */
  kepala: BarisTabel;
  judul: string;
  /** Bagian A: nama angka tanpa asalnya, misalnya { Omzet: '190000' }. */
  hasil: BarisTabel;
  /** Baris mentah tiap bagian, tanpa judul bagiannya. */
  bagian: Record<string, string[][]>;
  /** Bagian B, C, dan D sebagai tabel. Baris pertamanya cara hitung, baris keduanya judul kolom. */
  tabel: Record<'B' | 'C' | 'D', BarisTabel[]>;
}

export function bacaCsv(teks: string): IsiCsv {
  const [tanda, [judul = ''] = [], ...sisanya] = pisahkan(teks.replace(/^\uFEFF/, ''));
  if (tanda?.[0] !== 'sep=') throw new Error('Baris pertama harus sep=;');
  const kepala: BarisTabel = {};
  const bagian: Record<string, string[][]> = {};
  let kini: string[][] | undefined;
  for (const baris of sisanya) {
    const huruf = /^([A-F])\. [A-Z ]+$/.exec(baris[0] ?? '')?.[1];
    if (huruf) kini = bagian[huruf] = [];
    else if (baris.every((sel) => sel === '')) continue;
    else if (kini) kini.push(baris);
    else {
      const [nama = '', ...nilai] = (baris[0] ?? '').split(': ');
      kepala[nama] = nilai.join(': ');
    }
  }
  const jadiTabel = ([, nama = [], ...isi]: string[][] = []) =>
    isi.map((baris) => Object.fromEntries(nama.map((n, i) => [n, baris[i] ?? ''])));
  const hasil = Object.fromEntries((bagian.A ?? []).map(([nama = '', nilai = '']) => [nama.replace(/ \(.*\)$/, ''), nilai]));
  return { kepala, judul, hasil, bagian, tabel: { B: jadiTabel(bagian.B), C: jadiTabel(bagian.C), D: jadiTabel(bagian.D) } };
}

function pisahkan(teks: string): string[][] {
  const hasil: string[][] = [[]];
  let sel = '';
  let dikutip = false;
  for (let i = 0; i < teks.length; i++) {
    const huruf = teks[i];
    if (dikutip) {
      if (huruf !== '"') sel += huruf;
      else if (teks[i + 1] === '"') sel += teks[i++];
      else dikutip = false;
    } else if (huruf === '"') dikutip = true;
    else if (huruf === ';' || huruf === '\n') {
      hasil.at(-1)?.push(sel);
      sel = '';
      if (huruf === '\n') hasil.push([]);
    } else if (huruf !== '\r') sel += huruf;
  }
  return hasil.slice(0, -1);
}
