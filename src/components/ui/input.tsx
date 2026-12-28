import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export function Input({ className, 'aria-invalid': salah, ...sisanya }: ComponentProps<'input'>) {
  return <input className={cn('input', salah && 'is-invalid', className)} aria-invalid={salah} {...sisanya} />;
}

export function Select({ className, 'aria-invalid': salah, ...sisanya }: ComponentProps<'select'>) {
  return <select className={cn('select', salah && 'is-invalid', className)} aria-invalid={salah} {...sisanya} />;
}
