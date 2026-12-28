// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAMBAR_MENU, GambarMenu } from '@/components/gambar-menu';
import { Isian } from '@/components/isian';
import { konfirmasi, WadahKonfirmasi } from '@/components/konfirmasi';
import { Modal } from '@/components/modal';
import { toast, WadahToast } from '@/components/toast';
import { GalatApi } from '@/lib/galat-api';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Modal', () => {
  function buka(onKirim: (isian: FormData) => void | Promise<void>) {
    const onTutup = vi.fn();
    render(
      <Modal buka onTutup={onTutup} judul="Tambah kategori" onKirim={onKirim}>
        <Isian name="namaKategori" label="Nama kategori" />
      </Modal>,
    );
    return onTutup;
  }

  it('memfokuskan isian pertama, mengirim nilainya, lalu menutup', async () => {
    const terkirim = vi.fn();
    const onTutup = buka((isian) => terkirim(isian.get('namaKategori')));
    expect(document.activeElement).toBe(screen.getByLabelText('Nama kategori'));
    await userEvent.keyboard('Sate{Enter}');
    expect(terkirim).toHaveBeenCalledWith('Sate');
    expect(onTutup).toHaveBeenCalledOnce();
  });

  it('tidak ikut mengirim formulir yang membungkusnya', async () => {
    const kirimLuar = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const kirimModal = vi.fn();
    render(
      <form onSubmit={kirimLuar}>
        <Modal buka onTutup={() => {}} judul="Isian belum disimpan" labelKirim="Buang isian" onKirim={kirimModal}>
          <p>Yakin?</p>
        </Modal>
      </form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Buang isian' }));
    expect(kirimModal).toHaveBeenCalledOnce();
    expect(kirimLuar).not.toHaveBeenCalled();
  });

  it('menandai kolom yang salah dan tetap terbuka', async () => {
    const onTutup = buka(() => {
      throw new GalatApi(400, 'Validasi gagal', { namaKategori: 'Nama kategori wajib diisi' });
    });
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    const isian = screen.getByLabelText('Nama kategori');
    expect(isian.getAttribute('aria-invalid')).toBe('true');
    expect(isian.getAttribute('aria-describedby')).toBe(screen.getByText('Nama kategori wajib diisi').id);
    expect(screen.queryByText('Validasi gagal')).toBeNull();
    expect(onTutup).not.toHaveBeenCalled();
  });

  it('menampilkan pesan umum di atas formulir bila kolomnya tidak ada', async () => {
    const onTutup = buka(() => {
      throw new GalatApi(409, 'Kategori masih dipakai.');
    });
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(screen.getByRole('alert').textContent).toBe('Kategori masih dipakai.');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Simpan' }).disabled).toBe(false);
    expect(onTutup).not.toHaveBeenCalled();
  });

  it('mematikan tombol selama menyimpan', async () => {
    let lepaskan = () => {};
    const onTutup = buka(() => new Promise<void>((selesai) => (lepaskan = selesai)));
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Menyimpan...' }).disabled).toBe(true);
    expect(onTutup).not.toHaveBeenCalled();
    lepaskan();
    await waitFor(() => expect(onTutup).toHaveBeenCalledOnce());
  });

  it('Escape dan Batal menutup tanpa mengirim', async () => {
    const kirim = vi.fn();
    const onTutup = buka(kirim);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Batal' }));
    expect(onTutup).toHaveBeenCalledTimes(2);
    expect(kirim).not.toHaveBeenCalled();
  });
});

describe('konfirmasi', () => {
  it.each([
    ['Ya, keluar', true],
    ['Batal', false],
  ])('tombol %s menjawab %s', async (tombol, hasil) => {
    render(<WadahKonfirmasi />);
    let jawaban: Promise<boolean> | undefined;
    act(() => {
      jawaban = konfirmasi({ judul: 'Keluar?', pesan: 'Data yang sudah disimpan tetap aman.', labelYa: 'Ya, keluar' });
    });
    await userEvent.click(screen.getByRole('button', { name: tombol }));
    expect(await jawaban).toBe(hasil);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('toast', () => {
  it('muncul lalu hilang sendiri setelah durasinya habis', () => {
    vi.useFakeTimers();
    render(<WadahToast />);
    act(() => toast('Catatan disimpan.'));
    expect(screen.getByRole('status').textContent).toContain('Catatan disimpan.');
    act(() => vi.advanceTimersByTime(4200));
    act(() => vi.advanceTimersByTime(220));
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('GambarMenu', () => {
  it('punya sepuluh pilihan sesuai PRD bagian 6', () => {
    expect(Object.keys(GAMBAR_MENU)).toEqual([
      'nasi', 'sate', 'bacem', 'gorengan', 'kepala', 'sosis', 'mie', 'telur', 'minuman', 'lainnya',
    ]);
  });

  it('kunci yang tidak dikenal digambar sebagai lainnya', () => {
    const isi = (kunci: string) => render(<GambarMenu kunci={kunci} />).container.innerHTML;
    expect(isi('toString')).toBe(isi('lainnya'));
  });
});
