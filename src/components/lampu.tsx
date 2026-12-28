import { useId } from 'react';

/** Ilustrasi lampu teplok untuk halaman masuk dan kartu hari ini. Warnanya bagian dari gambar. */
export function Lampu() {
  // Id gradien dibuat unik supaya dua lampu dalam satu halaman tidak saling memakai gradien.
  const cahaya = useId();
  const kaca = useId();
  return (
    <svg viewBox="0 0 200 240" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={cahaya} cx="50%" cy="58%" r="50%">
          <stop offset="0%" stopColor="#FFD58A" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#FFB547" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#E2700E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={kaca} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE7B8" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFB547" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="138" r="96" fill={`url(#${cahaya})`} />
      <path d="M100 8v22" stroke="#A99C8E" strokeWidth="3" strokeLinecap="round" />
      <path d="M82 30h36l-6 18H88z" fill="#3A3029" stroke="#5A4A3E" strokeWidth="2" strokeLinejoin="round" />
      <path d="M70 48h60l8 92a14 14 0 0 1-14 15H76a14 14 0 0 1-14-15z" fill={`url(#${kaca})`} stroke="#E8C48A" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 88c-10 12-12 22-6 32 3 5 9 5 12 0 6-10 4-20-6-32z" fill="#FFB547" />
      <path d="M100 100c-5 7-6 13-3 18 1.5 2.5 4.5 2.5 6 0 3-5 2-11-3-18z" fill="#FFF1D2" />
      <rect x="94" y="120" width="12" height="16" rx="2" fill="#5A4A3E" />
      <path d="M60 155h80l10 40a10 10 0 0 1-10 12H60a10 10 0 0 1-10-12z" fill="#3A3029" stroke="#5A4A3E" strokeWidth="2" strokeLinejoin="round" />
      <path d="M58 175h84" stroke="#5A4A3E" strokeWidth="2" />
    </svg>
  );
}
