import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { useLoaderData, useNavigate } from 'react-router';
import { GambarMenu } from '@/components/gambar-menu';
import { IkonLampu, IkonPeringatan } from '@/components/ikon';
import { Lampu } from '@/components/lampu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { pesanGalat } from '@/lib/api';
import { masuk } from '@/lib/sesi';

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
        <FormulirMasuk />
      </main>
    </div>
  );
}

function FormulirMasuk() {
  const pindah = useNavigate();
  const [pesan, setPesan] = useState(useLoaderData<string>());
  const [memeriksa, setMemeriksa] = useState(false);
  const [terlihat, setTerlihat] = useState(false);
  const username = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);

  useEffect(() => username.current?.focus(), []);

  async function kirim(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const kotakSandi = password.current;
    const nama = username.current?.value.trim();
    if (!nama || !kotakSandi?.value) {
      setPesan('Username dan password wajib diisi.');
      return;
    }
    setMemeriksa(true);
    try {
      const tujuan = await masuk(nama, kotakSandi.value);
      await pindah(tujuan, { replace: true });
    } catch (galat) {
      setMemeriksa(false);
      kotakSandi.value = '';
      kotakSandi.focus();
      setPesan(pesanGalat(galat));
    }
  }

  return (
    <form className="login-card" noValidate onSubmit={kirim}>
      <h1>Masuk</h1>
      {pesan && (
        <div className="alert alert-error" role="alert">
          <IkonPeringatan />
          <span>{pesan}</span>
        </div>
      )}
      <div className="field">
        <label htmlFor="login-username">Username</label>
        <Input
          ref={username}
          id="login-username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="login-password">Password</label>
        <div className="password-wrap">
          <Input
            ref={password}
            id="login-password"
            name="password"
            type={terlihat ? 'text' : 'password'}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="password-toggle"
            aria-label={terlihat ? 'Sembunyikan password' : 'Tampilkan password'}
            onClick={() => setTerlihat(!terlihat)}
          >
            {terlihat ? 'Sembunyi' : 'Lihat'}
          </button>
        </div>
      </div>
      <Button type="submit" disabled={memeriksa}>
        {memeriksa ? 'Memeriksa...' : 'Masuk'}
      </Button>
    </form>
  );
}
