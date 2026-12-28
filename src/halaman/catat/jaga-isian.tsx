import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';
import { Modal } from '@/components/modal';
import { adaIsianTertunda, tandaiIsian, TANYA_BUANG } from '@/lib/isian-tertunda';

/** Bertanya sebelum pindah tanggal, pindah halaman, atau menutup tab saat ada isian yang belum disimpan. */
export function JagaIsian({ tertunda }: { tertunda: boolean }) {
  const setuju = useRef(false);
  const penahan = useBlocker(({ currentLocation: dari, nextLocation: ke }) =>
    adaIsianTertunda() && (dari.pathname !== ke.pathname || dari.search !== ke.search));

  useEffect(() => {
    tandaiIsian(tertunda);
    if (!tertunda) return;
    const tahan = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', tahan);
    return () => {
      window.removeEventListener('beforeunload', tahan);
      tandaiIsian(false);
    };
  }, [tertunda]);

  function tutup() {
    if (setuju.current) penahan.proceed?.();
    else penahan.reset?.();
    setuju.current = false;
  }

  return (
    <Modal
      buka={penahan.state === 'blocked'}
      onTutup={tutup}
      judul={TANYA_BUANG.judul}
      labelKirim={TANYA_BUANG.labelYa}
      bahaya
      onKirim={() => {
        setuju.current = true;
      }}
    >
      <p className="mb-3 text-muted-foreground">{TANYA_BUANG.pesan}</p>
    </Modal>
  );
}
