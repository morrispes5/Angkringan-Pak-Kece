import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { Kerangka, type TandaRute } from '@/components/kerangka';
import { Admin } from '@/halaman/admin';
import { Analisis } from '@/halaman/analisis';
import { Beranda } from '@/halaman/beranda';
import { Cabang } from '@/halaman/cabang';
import { Catat } from '@/halaman/catat';
import { Kategori } from '@/halaman/kategori';
import { Masuk } from '@/halaman/masuk';
import { Menu } from '@/halaman/menu';
import { Rekap } from '@/halaman/rekap';
import { Tutorial } from '@/halaman/tutorial';
import { sudahMasuk, wajibMasuk } from '@/lib/sesi';

// Alamat kosong dan alamat yang tidak dikenal kembali ke beranda, sama seperti acuan.
const keBeranda = <Navigate to="/beranda" replace />;

const tanda = (nav: string, tab?: string): TandaRute => ({ nav, tab });

// Contoh komponen untuk pemeriksaan tampilan. Hanya ada saat `pnpm dev`, tidak ikut ke hasil build.
const ruteKhususDev: RouteObject[] = import.meta.env.DEV
  ? [{ path: 'komponen', lazy: async () => ({ Component: (await import('@/halaman/komponen')).ContohKomponen }) }]
  : [];

export const router = createBrowserRouter([
  { path: '/masuk', element: <Masuk />, loader: sudahMasuk, HydrateFallback: () => null },
  {
    path: '/',
    element: <Kerangka />,
    loader: wajibMasuk,
    HydrateFallback: () => null,
    children: [
      { index: true, element: keBeranda },
      { path: 'beranda', element: <Beranda />, handle: tanda('beranda') },
      { path: 'catat', element: <Catat />, handle: tanda('catat') },
      { path: 'analisis', element: <Analisis />, handle: tanda('analisis', '/analisis') },
      { path: 'rekap', element: <Rekap />, handle: tanda('analisis', '/rekap') },
      { path: 'data/menu', element: <Menu />, handle: tanda('data', '/data/menu') },
      { path: 'data/kategori', element: <Kategori />, handle: tanda('data', '/data/kategori') },
      { path: 'data/cabang', element: <Cabang />, handle: tanda('data', '/data/cabang') },
      { path: 'data/admin', element: <Admin />, handle: tanda('data', '/data/admin') },
      { path: 'tutorial', element: <Tutorial />, handle: tanda('tutorial') },
      ...ruteKhususDev,
    ],
  },
  { path: '*', element: keBeranda },
]);
