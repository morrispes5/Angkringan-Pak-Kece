import { createContext, useContext, type ComponentProps, type ReactNode } from 'react';
import { Input, Select } from '@/components/ui/input';

/** Pesan salah per kolom. Diisi oleh Modal atau formulir, dibaca oleh isian dengan nama yang sama. */
export const KesalahanIsian = createContext<Record<string, string>>({});

interface PropertiDasar {
  name: string;
  label: string;
  hint?: ReactNode;
}

function useBagianIsian({ name, hint }: Pick<PropertiDasar, 'name' | 'hint'>) {
  const pesan = useContext(KesalahanIsian)[name];
  const id = `f-${name}`;
  const penjelas = [hint && `${id}-hint`, pesan && `${id}-salah`].filter(Boolean).join(' ');
  return {
    pesan,
    id,
    aria: { 'aria-invalid': pesan ? (true as const) : undefined, 'aria-describedby': penjelas || undefined },
  };
}

function Bingkai({ id, label, hint, pesan, children }: { id: string; label: string; hint?: ReactNode; pesan?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && (
        <span className="hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {pesan && (
        <span className="field-error" id={`${id}-salah`}>
          {pesan}
        </span>
      )}
    </div>
  );
}

type PropertiIsian = PropertiDasar & Omit<ComponentProps<'input'>, 'name' | 'id'> & {
  /** Teks kecil di depan angka, misalnya "Rp". */
  prefix?: string;
};

export function Isian({ name, label, hint, prefix, ...sisanya }: PropertiIsian) {
  const { id, pesan, aria } = useBagianIsian({ name, hint });
  const kotak = <Input id={id} name={name} {...aria} {...sisanya} />;
  return (
    <Bingkai id={id} label={label} hint={hint} pesan={pesan}>
      {prefix ? (
        <div className="input-prefix">
          <span>{prefix}</span>
          {kotak}
        </div>
      ) : (
        kotak
      )}
    </Bingkai>
  );
}

type PropertiPilihan = PropertiDasar & Omit<ComponentProps<'select'>, 'name' | 'id'>;

export function IsianPilihan({ name, label, hint, ...sisanya }: PropertiPilihan) {
  const { id, pesan, aria } = useBagianIsian({ name, hint });
  return (
    <Bingkai id={id} label={label} hint={hint} pesan={pesan}>
      <Select id={id} name={name} {...aria} {...sisanya} />
    </Bingkai>
  );
}
