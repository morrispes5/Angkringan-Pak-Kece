import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Menggabungkan nama kelas. Bila dua kelas Tailwind bertabrakan, yang terakhir dipakai. */
export function cn(...kelas: ClassValue[]): string {
  return twMerge(clsx(kelas));
}
