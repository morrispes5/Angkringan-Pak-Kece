import { LucideProvider } from 'lucide-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { WadahKonfirmasi } from '@/components/konfirmasi';
import { WadahToast } from '@/components/toast';
import { aturSaatSesiHabis } from '@/lib/api';
import { akhiriSesi } from '@/lib/sesi';
import { router } from '@/rute';
import '@/styles/index.css';

const akar = document.getElementById('app');
if (!akar) throw new Error('Elemen #app tidak ada di index.html.');

aturSaatSesiHabis((pesan) => {
  const { pathname, search } = router.state.location;
  if (akhiriSesi(pathname + search, pesan)) void router.navigate('/masuk', { replace: true });
});

createRoot(akar).render(
  <StrictMode>
    <LucideProvider strokeWidth={1.9}>
      <RouterProvider router={router} />
      <WadahKonfirmasi />
      <WadahToast />
    </LucideProvider>
  </StrictMode>,
);
