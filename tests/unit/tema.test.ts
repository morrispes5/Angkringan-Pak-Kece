import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tema = readFileSync('src/styles/tema.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Isi satu blok CSS sebagai pasangan nama variabel dan nilainya. */
function variabel(pemilih: string): Map<string, string> {
  const mulai = tema.indexOf(`${pemilih} {`);
  if (mulai < 0) throw new Error(`Blok ${pemilih} tidak ditemukan.`);
  const isi = tema.slice(tema.indexOf('{', mulai) + 1, tema.indexOf('}', mulai));
  return new Map([...isi.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]));
}

const baru = variabel("[data-tema='baru']");
const acuan = variabel("[data-tema='acuan']");

describe('tema', () => {
  it('kedua palet punya daftar variabel yang sama', () => {
    expect([...baru.keys()].sort()).toEqual([...acuan.keys()].sort());
  });

  it.each([
    ['--bg', '#F4F8F9', '#FAF6F1'],
    ['--surface-2', '#E8F0F2', '#F5EEE6'],
    ['--line', '#D9E5E8', '#EDE4D9'],
    ['--accent', '#0E6E83', '#E2700E'],
    ['--accent-2', '#0A5667', '#C95F06'],
    ['--accent-soft', '#DDF0F4', '#FDEEDD'],
    ['--accent-terang', '#4FC3D9', '#E2700E'],
    ['--dark', '#10242B', '#221B16'],
    ['--dark-2', '#1B343D', '#30271F'],
  ])('%s sesuai PRD bagian 7', (nama, nilaiBaru, nilaiAcuan) => {
    expect(baru.get(nama)?.toUpperCase()).toBe(nilaiBaru);
    expect(acuan.get(nama)?.toUpperCase()).toBe(nilaiAcuan);
  });

  it('tidak ada warna yang ditulis langsung di luar tema.css', () => {
    const boleh = ['src/styles/tema.css', 'src/components/gambar-menu.tsx', 'src/components/lampu.tsx'];
    const melanggar = globSync('src/**/*.{ts,tsx,css}')
      .filter((berkas) => !boleh.includes(berkas))
      .filter((berkas) => /#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch)a?\(/i.test(readFileSync(berkas, 'utf8')));
    expect(melanggar).toEqual([]);
  });

  it('semua variabel yang dipakai sudah didefinisikan', () => {
    const tersedia = new Set([...tema.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
    const dipakai = [...readFileSync('src/styles/app.css', 'utf8').matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
    // --toast-ms diisi langsung oleh komponen toast.
    expect([...new Set(dipakai)].filter((nama) => nama !== '--toast-ms' && !tersedia.has(nama))).toEqual([]);
  });
});
