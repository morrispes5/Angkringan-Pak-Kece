import { Dialog } from 'radix-ui';
import { useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { IkonPeringatan } from '@/components/ikon';
import { KesalahanIsian } from '@/components/isian';
import { Button } from '@/components/ui/button';
import { GalatApi } from '@/lib/galat-api';

interface PropertiModal {
  buka: boolean;
  onTutup: () => void;
  judul: string;
  deskripsi?: string;
  labelKirim?: string;
  bahaya?: boolean;
  /**
   * Dipanggil saat tombol simpan ditekan. Modal menutup sendiri bila berhasil.
   * Bila melempar GalatApi, modal tetap terbuka dan pesannya tampil di kolom atau di atas formulir.
   */
  onKirim: (isian: FormData) => void | Promise<void>;
  children: ReactNode;
}

export function Modal({ buka, onTutup, ...isi }: PropertiModal) {
  return (
    <Dialog.Root open={buka} onOpenChange={(terbuka) => !terbuka && onTutup()}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop">
          {/* Dipisah supaya pesan salah dan status kirim kembali kosong setiap kali modal dibuka. */}
          <IsiModal onTutup={onTutup} {...isi} />
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function IsiModal({ onTutup, judul, deskripsi, labelKirim = 'Simpan', bahaya = false, onKirim, children }: Omit<PropertiModal, 'buka'>) {
  const formulir = useRef<HTMLFormElement>(null);
  const pembuka = useRef<Element | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const [pesan, setPesan] = useState('');
  const [kesalahan, setKesalahan] = useState<Record<string, string>>({});

  async function kirim(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // Lewat portal pun React meneruskan submit ke formulir induknya. Tanpa ini, tombol di modal ikut mengirim formulir di belakangnya.
    e.stopPropagation();
    const form = e.currentTarget;
    setPesan('');
    setKesalahan({});
    setMengirim(true);
    try {
      await onKirim(new FormData(form));
      onTutup();
    } catch (galat) {
      setMengirim(false);
      if (!(galat instanceof GalatApi)) {
        console.error(galat);
        setPesan('Terjadi kesalahan.');
        return;
      }
      setKesalahan(galat.kesalahan);
      const adaKolomnya = Object.keys(galat.kesalahan).some((nama) => form.elements.namedItem(nama));
      if (!adaKolomnya) setPesan(galat.message || 'Periksa kembali isian.');
    }
  }

  function fokusPertama(e: Event) {
    e.preventDefault();
    pembuka.current ??= document.activeElement;
    const pertama =
      formulir.current?.querySelector<HTMLElement>('input:not([type=hidden]):not([readonly]), select, textarea') ??
      formulir.current?.querySelector<HTMLElement>('[type=submit]');
    pertama?.focus();
  }

  function kembalikanFokus(e: Event) {
    e.preventDefault();
    // StrictMode sempat melepas lalu memasang ulang modal yang baru dibuka. Selama formulirnya ada, fokus tetap di modal.
    if (formulir.current) return;
    if (pembuka.current instanceof HTMLElement) pembuka.current.focus();
  }

  return (
    <Dialog.Content
      asChild
      onOpenAutoFocus={fokusPertama}
      onCloseAutoFocus={kembalikanFokus}
      {...(deskripsi ? {} : { 'aria-describedby': undefined })}
    >
      <form className="modal" noValidate ref={formulir} onSubmit={kirim}>
        <div className="modal-head">
          <Dialog.Title>{judul}</Dialog.Title>
          {deskripsi && <Dialog.Description>{deskripsi}</Dialog.Description>}
        </div>
        <div className="modal-body">
          {pesan && (
            <div className="alert alert-error" role="alert">
              <IkonPeringatan />
              <span>{pesan}</span>
            </div>
          )}
          <KesalahanIsian value={kesalahan}>{children}</KesalahanIsian>
        </div>
        <div className="modal-foot">
          <Dialog.Close asChild>
            <Button variant="ghost">Batal</Button>
          </Dialog.Close>
          <Button type="submit" variant={bahaya ? 'danger' : 'primary'} disabled={mengirim}>
            {mengirim ? 'Menyimpan...' : labelKirim}
          </Button>
        </div>
      </form>
    </Dialog.Content>
  );
}
