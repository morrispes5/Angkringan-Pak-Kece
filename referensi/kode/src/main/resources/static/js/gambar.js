// Gambar menu angkringan (SVG datar, tanpa file gambar). Kunci sama dengan kolom menu.gambar di database.

const svg = (bg, isi) =>
    `<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="46" fill="${bg}"/>${isi}</svg>`;

const tusuk = (x1, y1, x2, y2) =>
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#B98A5A" stroke-width="3" stroke-linecap="round"/>`;

export const GAMBAR = {
    nasi: {
        label: 'Nasi',
        svg: svg('#E8F3DD', `
            <path d="M14 62 48 20l34 42z" fill="#5E9B3C"/>
            <path d="M22 60 48 28l26 32z" fill="#79B64F"/>
            <path d="M48 28v32" stroke="#4E8530" stroke-width="2"/>
            <ellipse cx="48" cy="58" rx="22" ry="13" fill="#FFFFFF"/>
            <ellipse cx="48" cy="54" rx="17" ry="9" fill="#FBFAF4"/>
            <circle cx="40" cy="54" r="1.6" fill="#EDE9DC"/><circle cx="50" cy="51" r="1.6" fill="#EDE9DC"/>
            <circle cx="56" cy="57" r="1.6" fill="#EDE9DC"/><circle cx="45" cy="59" r="1.6" fill="#EDE9DC"/>
            <path d="M54 50c3-2 7-1 8 1-3 2-6 2-8-1z" fill="#C0392B"/>
            <path d="M18 70h60" stroke="#C9B48A" stroke-width="5" stroke-linecap="round"/>`)
    },
    sate: {
        label: 'Sate',
        svg: svg('#FCE6D2', `
            ${tusuk(22, 78, 70, 18)}${tusuk(32, 82, 80, 24)}
            <rect x="30" y="50" width="13" height="11" rx="4" transform="rotate(-50 36 55)" fill="#8B4A1F"/>
            <rect x="39" y="39" width="13" height="11" rx="4" transform="rotate(-50 45 44)" fill="#A35A26"/>
            <rect x="48" y="28" width="13" height="11" rx="4" transform="rotate(-50 54 33)" fill="#8B4A1F"/>
            <rect x="40" y="55" width="13" height="11" rx="4" transform="rotate(-50 46 60)" fill="#B5652B"/>
            <rect x="49" y="44" width="13" height="11" rx="4" transform="rotate(-50 55 49)" fill="#8B4A1F"/>
            <rect x="58" y="33" width="13" height="11" rx="4" transform="rotate(-50 64 38)" fill="#A35A26"/>
            <path d="M34 54l6-3M44 42l5-3M53 31l5-3M44 59l5-3M53 48l5-3M62 37l5-3" stroke="#E6A15C" stroke-width="1.6" stroke-linecap="round"/>`)
    },
    bacem: {
        label: 'Bacem',
        svg: svg('#F4E4D4', `
            <ellipse cx="48" cy="66" rx="30" ry="8" fill="#E2CDB5"/>
            <path d="M20 50l14-10h22L42 50z" fill="#9B5B2E"/>
            <path d="M20 50h22v14H20z" fill="#7A4520"/>
            <path d="M42 50l14-10v14L42 64z" fill="#6A3B1A"/>
            <path d="M46 44l14-8h18L64 44z" fill="#B87A43"/>
            <path d="M46 44h18v16H46z" fill="#96602F"/>
            <path d="M64 44l14-8v16l-14 8z" fill="#7F5027"/>
            <circle cx="52" cy="50" r="1.4" fill="#C99A64"/><circle cx="58" cy="54" r="1.4" fill="#C99A64"/>
            <circle cx="27" cy="56" r="1.2" fill="#A36A3A"/><circle cx="34" cy="59" r="1.2" fill="#A36A3A"/>`)
    },
    gorengan: {
        label: 'Gorengan',
        svg: svg('#FFF0C8', `
            <ellipse cx="48" cy="68" rx="32" ry="8" fill="#E8D7A8"/>
            <path d="M18 58c2-14 16-20 26-16 8-8 24-6 30 6 6 10-2 20-12 20H28c-8 0-11-4-10-10z" fill="#E09A2D"/>
            <path d="M24 56c4-8 12-10 18-7M50 46c6-3 14-1 18 5" stroke="#F6C063" stroke-width="3" stroke-linecap="round" fill="none"/>
            <path d="M30 62l3-3M44 60l3 2M58 58l2 3M38 52l2-2" stroke="#9D5E12" stroke-width="2" stroke-linecap="round"/>
            <path d="M34 56c2 1 4 1 6 0M52 54c2 1 4 1 6 0" stroke="#5E9B3C" stroke-width="2.4" stroke-linecap="round"/>`)
    },
    kepala: {
        label: 'Kepala',
        svg: svg('#FDE3D6', `
            ${tusuk(48, 86, 48, 56)}
            <path d="M38 26c0-6 4-8 6-4 1-6 6-7 7-2 2-5 8-3 6 3" fill="#D63A2B"/>
            <circle cx="48" cy="42" r="17" fill="#C9772E"/>
            <circle cx="44" cy="38" r="12" fill="#DB8A3D"/>
            <path d="M63 42l10 4-10 4z" fill="#F2B530"/>
            <circle cx="55" cy="38" r="3" fill="#2B1E16"/><circle cx="56" cy="37" r="1" fill="#fff"/>
            <path d="M58 52c2 5 0 9-3 9-2 0-3-3-2-6" fill="#D63A2B"/>`)
    },
    sosis: {
        label: 'Sosis Solo',
        svg: svg('#F6E7D2', `
            <ellipse cx="48" cy="70" rx="30" ry="7" fill="#E6D2B4"/>
            <rect x="16" y="40" width="64" height="22" rx="11" transform="rotate(-12 48 51)" fill="#E9B872"/>
            <rect x="16" y="40" width="64" height="22" rx="11" transform="rotate(-12 48 51)" fill="none" stroke="#C88E46" stroke-width="2"/>
            <path d="M30 44l4 18M42 41l4 18M54 38l4 18M66 36l4 17" stroke="#D39E58" stroke-width="2.4" stroke-linecap="round" transform="rotate(-2 48 51)"/>
            <ellipse cx="20" cy="56" rx="4" ry="9" transform="rotate(-12 20 56)" fill="#F5D7A4"/>
            <ellipse cx="20" cy="56" rx="2" ry="5" transform="rotate(-12 20 56)" fill="#B76B3A"/>`)
    },
    mie: {
        label: 'Mie, Daun, Botok',
        svg: svg('#E8F3DD', `
            <path d="M12 64c10-26 62-26 72 0z" fill="#5E9B3C"/>
            <path d="M18 62c10-18 50-18 60 0z" fill="#79B64F"/>
            <path d="M24 60c4-8 8-8 10 0s6 8 8 0 6-8 8 0 6 8 8 0 6-8 8 0" stroke="#F3C64A" stroke-width="4" fill="none" stroke-linecap="round"/>
            <path d="M28 52c4-7 8-7 10 0s6 7 8 0 6-7 8 0 6 7 8 0" stroke="#F7D66E" stroke-width="4" fill="none" stroke-linecap="round"/>
            <circle cx="40" cy="46" r="3" fill="#D63A2B"/><circle cx="58" cy="47" r="2.4" fill="#5E9B3C"/>
            <path d="M14 66h68" stroke="#C9B48A" stroke-width="5" stroke-linecap="round"/>`)
    },
    telur: {
        label: 'Telur Puyuh',
        svg: svg('#F3EEE4', `
            ${tusuk(48, 88, 48, 12)}
            <ellipse cx="48" cy="26" rx="10" ry="11" fill="#9A5A2A"/>
            <ellipse cx="48" cy="48" rx="10" ry="11" fill="#A9652F"/>
            <ellipse cx="48" cy="70" rx="10" ry="11" fill="#9A5A2A"/>
            <ellipse cx="45" cy="23" rx="3" ry="4" fill="#C88A52"/><ellipse cx="45" cy="45" rx="3" ry="4" fill="#C88A52"/>
            <ellipse cx="45" cy="67" rx="3" ry="4" fill="#C88A52"/>`)
    },
    minuman: {
        label: 'Minuman',
        svg: svg('#E3EEF6', `
            <path d="M28 24h40l-5 52a6 6 0 0 1-6 5H39a6 6 0 0 1-6-5z" fill="#DCEBF5" stroke="#9DBBD2" stroke-width="2"/>
            <path d="M31 40h34l-3.5 36a5 5 0 0 1-5 4.5H39.5a5 5 0 0 1-5-4.5z" fill="#C46A1C"/>
            <rect x="37" y="44" width="9" height="9" rx="2" fill="#F4E0C8" opacity=".85"/>
            <rect x="49" y="50" width="9" height="9" rx="2" fill="#F4E0C8" opacity=".85"/>
            <path d="M56 12l-6 50" stroke="#2E7D4F" stroke-width="3.5" stroke-linecap="round"/>`)
    },
    lainnya: {
        label: 'Lainnya',
        svg: svg('#F1E9DF', `
            <path d="M16 50h64a32 26 0 0 1-64 0z" fill="#B5652B"/>
            <path d="M16 50h64" stroke="#8B4A1F" stroke-width="4" stroke-linecap="round"/>
            <path d="M36 40c0-6 4-6 4-12M48 40c0-6 4-6 4-12M60 40c0-6 4-6 4-12" stroke="#C7B9A8" stroke-width="3" stroke-linecap="round" fill="none"/>`)
    }
};

export function gambar(kunci) {
    return (GAMBAR[kunci] || GAMBAR.lainnya).svg;
}
