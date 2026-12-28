// Ikon garis sederhana (viewBox 24x24), mewarisi warna teks lewat currentColor.
const wrap = (paths) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const icons = {
    lampu: wrap('<path d="M9 3h6M10 3l-1.5 4h7L14 3"/><path d="M7.5 7h9v10a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3z"/><path d="M12 11v4"/>'),
    dashboard: wrap('<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>'),
    transaksi: wrap('<path d="M7 4v16M7 20l-3-3M7 20l3-3"/><path d="M17 20V4M17 4l-3 3M17 4l3 3"/>'),
    laporan: wrap('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    master: wrap('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'),
    pembelian: wrap('<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.4L21 8H6"/><circle cx="10" cy="20.5" r="1"/><circle cx="17" cy="20.5" r="1"/>'),
    penjualan: wrap('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
    retur: wrap('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'),
    lonceng: wrap('<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>'),
    target: wrap('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>'),
    ide: wrap('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>'),
    analisis: wrap('<path d="M12 3v9l7.8 4.5"/><circle cx="12" cy="12" r="9"/>'),
    timbangan: wrap('<path d="M12 4v16M7 20h10"/><path d="M5 8h14"/><path d="M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z"/>'),
    tutup: wrap('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
    pengeluaran: wrap('<path d="M3 7a2 2 0 0 1 2-2h12v4"/><path d="M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14" r="1.2"/>'),
    menu: wrap('<path d="M4 3v8a3 3 0 0 0 3 3v7M7 3v5M10 3v8a3 3 0 0 1-3 3"/><path d="M17 3c-2 0-3 2.5-3 6s1 4 3 4v8M17 3v18"/>'),
    kategori: wrap('<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    admin: wrap('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    keluar: wrap('<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l5-5-5-5M15 12H3"/>'),
    plus: wrap('<path d="M12 5v14M5 12h14"/>'),
    kembali: wrap('<path d="M15 18l-6-6 6-6"/>'),
    edit: wrap('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    hapus: wrap('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    unduh: wrap('<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>'),
    cek: wrap('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    peringatan: wrap('<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.01"/>'),
    info: wrap('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>'),
    trend: wrap('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
    kalender: wrap('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    porsi: wrap('<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M8 8c0-2 1-2 1-4M12 8c0-2 1-2 1-4M16 8c0-2 1-2 1-4"/>'),
    stok: wrap('<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>'),
    kosong: wrap('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    mata: wrap('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    beranda: wrap('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    catat: wrap('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    rekap: wrap('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>'),
    tutorial: wrap('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 8h6"/>'),
    cabang: wrap('<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5 11v9h14v-9M10 20v-5h4v5"/>'),
    excel: wrap('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 13l4 5M13 13l-4 5"/>'),
    kiri: wrap('<path d="M15 18l-6-6 6-6"/>'),
    kanan: wrap('<path d="M9 18l6-6-6-6"/>'),
    minus: wrap('<path d="M5 12h14"/>'),
    simpan: wrap('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
    isi: wrap('<path d="M12 3v12M8 11l4 4 4-4"/><rect x="3" y="17" width="18" height="4" rx="1"/>')
};

// Ilustrasi lampu teplok untuk halaman login & dashboard.
export const lampIllustration = `
<svg viewBox="0 0 200 240" fill="none" aria-hidden="true">
  <defs>
    <radialGradient id="glow" cx="50%" cy="58%" r="50%">
      <stop offset="0%" stop-color="#FFD58A" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#FFB547" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#E2700E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFE7B8" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#FFB547" stop-opacity="0.25"/>
    </linearGradient>
  </defs>
  <circle cx="100" cy="138" r="96" fill="url(#glow)"/>
  <path d="M100 8v22" stroke="#A99C8E" stroke-width="3" stroke-linecap="round"/>
  <path d="M82 30h36l-6 18H88z" fill="#3A3029" stroke="#5A4A3E" stroke-width="2" stroke-linejoin="round"/>
  <path d="M70 48h60l8 92a14 14 0 0 1-14 15H76a14 14 0 0 1-14-15z" fill="url(#glass)" stroke="#E8C48A" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M100 88c-10 12-12 22-6 32 3 5 9 5 12 0 6-10 4-20-6-32z" fill="#FFB547"/>
  <path d="M100 100c-5 7-6 13-3 18 1.5 2.5 4.5 2.5 6 0 3-5 2-11-3-18z" fill="#FFF1D2"/>
  <rect x="94" y="120" width="12" height="16" rx="2" fill="#5A4A3E"/>
  <path d="M60 155h80l10 40a10 10 0 0 1-10 12H60a10 10 0 0 1-10-12z" fill="#3A3029" stroke="#5A4A3E" stroke-width="2" stroke-linejoin="round"/>
  <path d="M58 175h84" stroke="#5A4A3E" stroke-width="2"/>
</svg>`;
