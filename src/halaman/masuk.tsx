import { Link } from 'react-router';
import { GambarMenu } from '@/components/gambar-menu';
import { IkonLampu } from '@/components/ikon';
import { Lampu } from '@/components/lampu';
import { Button } from '@/components/ui/button';

const MAKANAN = ['nasi', 'sate', 'gorengan', 'bacem', 'sosis'];

export function Masuk() {
  return (
    <div className="login">
      <section className="login-art">
        <div className="brand">
          <span className="brand-mark">
            <IkonLampu />
          </span>
          <span className="brand-text">
            <strong>Angkringan Pak Kece</strong>
            <span>Catatan jualan harian</span>
          </span>
        </div>
        <div className="login-art-illustration">
          <Lampu />
        </div>
        <div className="login-foods">
          {MAKANAN.map((kunci) => (
            <span key={kunci}>
              <GambarMenu kunci={kunci} />
            </span>
          ))}
        </div>
      </section>
      <main className="login-panel">
        <div className="login-card">
          <h1>Masuk</h1>
          {/* SEMENTARA. Formulir nama pengguna dan kata sandi dibuat pada Milestone 4. */}
          <p className="mb-4 text-muted-foreground">Formulir masuk dikerjakan pada Milestone 4.</p>
          <Button asChild>
            <Link to="/beranda">Buka beranda</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
