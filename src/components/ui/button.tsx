import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const varianTombol = cva('btn', {
  variants: {
    variant: {
      primary: 'btn-primary',
      ghost: 'btn-ghost',
      light: 'btn-light',
      danger: 'btn-danger',
      dangerGhost: 'btn-danger-ghost',
      unduh: 'btn-unduh',
    },
    size: {
      default: '',
      sm: 'btn-sm',
      lg: 'btn-lg',
      icon: 'btn-sm btn-icon',
    },
  },
  defaultVariants: { variant: 'primary', size: 'default' },
});

interface PropertiTombol extends ComponentProps<'button'>, VariantProps<typeof varianTombol> {
  /** Memakai elemen anak sebagai tombol, misalnya <Link>, tanpa membungkusnya dengan <button>. */
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, type = 'button', ...sisanya }: PropertiTombol) {
  const kelas = cn(varianTombol({ variant, size }), className);
  if (asChild) return <Slot.Root className={kelas} {...sisanya} />;
  return <button type={type} className={kelas} {...sisanya} />;
}
