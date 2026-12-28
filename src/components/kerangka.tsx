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
import { inisial } from '@/lib/format';
import { bolehTinggalkan } from '@/lib/isian-tertunda';
import { keluar, KonteksSesi, pakaiCabang, useSesi, useSesiMentah } from '@/lib/sesi';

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
  const sesi = useSesiMentah();
  const { pathname } = useLocation();
  const tanda = useMatches().at(-1)?.handle as TandaRute | undefined;
  const tab = TAB[tanda?.nav ?? ''];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Kosong hanya sekejap, saat sesi baru saja berakhir dan halaman masuk sedang dibuka.
  if (!sesi) return null;
  return (
    <KonteksSesi value={sesi}>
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
          {/* Halaman dibuka ulang dari awal saat cabang diganti, supaya datanya ikut berganti. */}
          <div className="page" key={sesi.cabang?.kodeCabang}>
            <Outlet />
          </div>
        </main>
      </div>
    </KonteksSesi>
  );
}

const KELOLA = '__kelola';

function PilihCabang() {
  const pindah = useNavigate();
  const { cabang, daftarCabang } = useSesi();
  return (
    <label className="cabang-switch">
      <span className="cabang-switch-icon">
        <IkonCabang />
      </span>
      <select
        aria-label="Pilih cabang"
        value={cabang?.kodeCabang}
        onChange={async (e) => {
          const dipilih = e.target.value;
          if (dipilih === KELOLA) await pindah('/data/cabang');
          else if (await bolehTinggalkan()) pakaiCabang(dipilih);
        }}
      >
        {daftarCabang.map((c) => (
          <option key={c.kodeCabang} value={c.kodeCabang}>
            {c.namaCabang}
          </option>
        ))}
        <option value={KELOLA}>+ Kelola cabang…</option>
      </select>
    </label>
  );
}

function PenggunaAktif() {
  const pindah = useNavigate();
  const { pathname, search } = useLocation();
  const { namaLengkap, username } = useSesi().admin;

  async function tanyaKeluar() {
    if (!await bolehTinggalkan()) return;
    const setuju = await konfirmasi({
      judul: 'Keluar?',
      pesan: 'Data yang sudah disimpan tetap aman.',
      labelYa: 'Ya, keluar',
      bahaya: false,
    });
    if (!setuju) return;
    await keluar(pathname + search);
    await pindah('/masuk');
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
      <button type="button" className="icon-btn" title="Keluar" aria-label="Keluar" onClick={tanyaKeluar}>
        <IkonKeluar />
      </button>
    </div>
  );
}
