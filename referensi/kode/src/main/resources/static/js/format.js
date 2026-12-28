// Format angka, rupiah, dan tanggal gaya Indonesia.

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function esc(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function rupiah(amount) {
    const num = Number(amount ?? 0);
    if (!Number.isFinite(num)) return 'Rp0';
    const formatted = Math.abs(Math.round(num)).toLocaleString('id-ID');
    return `${num < 0 ? '-' : ''}Rp${formatted}`;
}

/** Rupiah ringkas untuk grafik: 1.250.000 -> 1,25 jt, 390.000 -> 390 rb. */
export function rupiahRingkas(amount) {
    const num = Number(amount ?? 0);
    const abs = Math.abs(num);
    if (abs >= 1_000_000) return `${(num / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;
    if (abs >= 1_000) return `${Math.round(num / 1_000).toLocaleString('id-ID')} rb`;
    return Math.round(num).toLocaleString('id-ID');
}

export function angka(value) {
    const num = Number(value ?? 0);
    return Number.isFinite(num) ? num.toLocaleString('id-ID') : '0';
}

export function isoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function today() {
    return isoDate(new Date());
}

export function parseIso(iso) {
    const [y, m, d] = String(iso).split('-').map(Number);
    return new Date(y, m - 1, d);
}

export function addDays(iso, days) {
    const d = parseIso(iso);
    d.setDate(d.getDate() + days);
    return isoDate(d);
}

export function tanggalPanjang(iso) {
    if (!iso) return '—';
    const d = parseIso(iso);
    return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function tanggalHari(iso) {
    if (!iso) return '—';
    const d = parseIso(iso);
    return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function tanggalPendek(iso) {
    if (!iso) return '—';
    const d = parseIso(iso);
    return `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]} ${d.getFullYear()}`;
}

export function hariPendek(iso) {
    return HARI_PENDEK[parseIso(iso).getDay()];
}

export function tanggalSingkat(iso) {
    const d = parseIso(iso);
    return `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]}`;
}

export function rentang(mulai, akhir) {
    if (!mulai || !akhir || mulai === akhir) return tanggalPanjang(mulai || akhir);
    return `${tanggalPendek(mulai)} – ${tanggalPendek(akhir)}`;
}

export function salam(date = new Date()) {
    const h = date.getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 18) return 'Selamat sore';
    return 'Selamat malam';
}

export function inisial(nama) {
    return String(nama || '?').split(/\s+/).filter(Boolean).slice(0, 2)
        .map((s) => s[0].toUpperCase()).join('');
}
