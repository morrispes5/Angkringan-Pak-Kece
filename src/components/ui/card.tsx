import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...sisanya }: ComponentProps<'section'>) {
  return <section className={cn('card', className)} {...sisanya} />;
}

export function CardHead({ className, ...sisanya }: ComponentProps<'div'>) {
  return <div className={cn('card-head', className)} {...sisanya} />;
}
