import { GAMBAR_MENU, GambarMenu } from '@/components/gambar-menu';

/** Pilihan gambar menu. Nilainya terkirim sebagai isian "gambar". */
export function PilihGambar({ awal = 'lainnya' }: { awal?: string }) {
  const terpilih = Object.hasOwn(GAMBAR_MENU, awal) ? awal : 'lainnya';
  return (
    <div className="field">
      <span className="label">Gambar</span>
      <div className="pic-picker">
        {Object.entries(GAMBAR_MENU).map(([kunci, { label }]) => (
          <label key={kunci} title={label}>
            <input type="radio" name="gambar" value={kunci} defaultChecked={kunci === terpilih} aria-label={label} />
            <span>
              <GambarMenu kunci={kunci} />
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
