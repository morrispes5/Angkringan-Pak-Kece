import { useEffect } from 'react';
import { Link, Outlet, useLocation, useMatches, useNavigate } from 'react-router';
import {
  IkonAnalisis,
  IkonBeranda,
  IkonCabang,
  IkonCatat,
  IkonData,
  IkonKeluar,
  IkonLampu,
  IkonTutorial,
} from '@/components/ikon';
import { konfirmasi } from '@/components/konfirmasi';
import { ADMIN_SEMENTARA, CABANG_SEMENTARA } from '@/lib/data-sementara';
import { inisial } from '@/lib/format';

const NAVIGASI = [
  { kunci: 'beranda', label: 'Beranda', Ikon: IkonBeranda, ke: '/beranda' },
  { kunci: 'catat', label: 'Catat Harian', Ikon: IkonCatat, ke: '/catat' },
  { kunci: 'analisis', label: 'Analisis', Ikon: IkonAnalisis, ke: '/analisis' },
  { kunci: 'data', label: 'Data', Ikon: IkonData, ke: '/data/menu' },
  { kunci: 'tutorial', label: 'Tutorial', Ikon: IkonTutorial, ke: '/tutorial' },
];

const TAB: Record<string, { ke: string; label: string }[]> = {
  analisis: [
    { ke: '/analisis', label: 'Per bulan & hari' },
    { ke: '/rekap', label: 'Rekap mingguan / tahunan' },
  ],
  data: [
    { ke: '/data/menu', label: 'Menu' },
    { ke: '/data/kategori', label: 'Kategori' },
    { ke: '/data/cabang', label: 'Cabang' },
    { ke: '/data/admin', label: 'Admin' },
  ],
};

/** Ditempel di setiap rute pada rute.tsx: menu mana yang menyala dan tab mana yang aktif. */
export interface TandaRute {
  nav: string;
  tab?: string;
}

export function Kerangka() {
  const { pathname } = useLocation();
  const tanda = useMatches().at(-1)?.handle as TandaRute | undefined;
  const tab = TAB[tanda?.nav ?? ''];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="shell">
      <aside className="side">
        <Link className="brand" to="/beranda" aria-label="Angkringan Pak Kece, ke beranda">
          <span className="brand-mark">
            <IkonLampu />
          </span>
          <span className="brand-text">
            <strong>Pak Kece</strong>
            <span>Angkringan</span>
          </span>
        </Link>
        <PilihCabang />
        <nav className="nav" aria-label="Menu utama">
          {NAVIGASI.map(({ kunci, label, Ikon, ke }) => {
            const aktif = kunci === tanda?.nav;
            return (
              <Link key={kunci} to={ke} className={aktif ? 'active' : undefined} aria-current={aktif ? 'page' : undefined}>
                <Ikon />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <PenggunaAktif />
      </aside>
      <main className="main">
        {tab && (
          <nav className="tabs" aria-label="Sub menu">
            {tab.map(({ ke, label }) => {
              const aktif = ke === tanda?.tab;
              return (
                <Link key={ke} to={ke} className={aktif ? 'active' : undefined} aria-current={aktif ? 'page' : undefined}>
                  {label}
                </Link>
              );
            })}
          </nav>
        )}
        <div className="page">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

const KELOLA = '__kelola';

function PilihCabang() {
  const pindah = useNavigate();
  return (
    <label className="cabang-switch">
      <span className="cabang-switch-icon">
        <IkonCabang />
      </span>
      <select
        aria-label="Pilih cabang"
        value={CABANG_SEMENTARA.kodeCabang}
        onChange={(e) => {
          if (e.target.value === KELOLA) pindah('/data/cabang');
        }}
      >
        <option value={CABANG_SEMENTARA.kodeCabang}>{CABANG_SEMENTARA.namaCabang}</option>
        <option value={KELOLA}>+ Kelola cabang…</option>
      </select>
    </label>
  );
}

function PenggunaAktif() {
  const pindah = useNavigate();
  const { namaLengkap, username } = ADMIN_SEMENTARA;

  async function keluar() {
    const setuju = await konfirmasi({
      judul: 'Keluar?',
      pesan: 'Data yang sudah disimpan tetap aman.',
      labelYa: 'Ya, keluar',
      bahaya: false,
    });
    // Penghapusan sesi ditambahkan pada Milestone 4.
    if (setuju) pindah('/masuk');
  }

  return (
    <div className="side-user">
      <span className="avatar" aria-hidden="true">
        {inisial(namaLengkap)}
      </span>
      <span className="side-user-name">
        <strong>{namaLengkap}</strong>
        <span>@{username}</span>
      </span>
      <button type="button" className="icon-btn" title="Keluar" aria-label="Keluar" onClick={keluar}>
        <IkonKeluar />
      </button>
    </div>
  );
}
