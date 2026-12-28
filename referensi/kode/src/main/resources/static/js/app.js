// Titik masuk aplikasi: cek sesi login, pilih cabang, susun kerangka halaman, dan routing berbasis hash (#/...).
import { api, getCabang, setCabang, setUnauthorizedHandler } from './api.js';
import { icons } from './icons.js';
import { esc, inisial } from './format.js';
import { confirmDialog, toast } from './ui.js';
import { renderLogin } from './views/login.js';
import { renderBeranda } from './views/beranda.js';
import { renderCatat } from './views/catat.js';
import { renderRekap } from './views/rekap.js';
import { renderAnalisis } from './views/analisis.js';
import { renderMenu } from './views/menu.js';
import { renderKategori } from './views/kategori.js';
import { renderCabang } from './views/cabang.js';
import { renderAdmin } from './views/admin.js';
import { renderTutorial } from './views/tutorial.js';

const app = document.getElementById('app');

const NAV = [
    { key: 'beranda', label: 'Beranda', icon: icons.beranda, href: '#/beranda' },
    { key: 'catat', label: 'Catat Harian', icon: icons.catat, href: '#/catat' },
    { key: 'analisis', label: 'Analisis', icon: icons.laporan, href: '#/analisis' },
    { key: 'data', label: 'Data', icon: icons.master, href: '#/data/menu' },
    { key: 'tutorial', label: 'Tutorial', icon: icons.tutorial, href: '#/tutorial' }
];

const DATA_TABS = [
    { key: 'menu', label: 'Menu', href: '#/data/menu' },
    { key: 'kategori', label: 'Kategori', href: '#/data/kategori' },
    { key: 'cabang', label: 'Cabang', href: '#/data/cabang' },
    { key: 'admin', label: 'Admin', href: '#/data/admin' }
];

const ANALISIS_TABS = [
    { key: 'bulan', label: 'Per bulan & hari', href: '#/analisis' },
    { key: 'rekap', label: 'Rekap mingguan / tahunan', href: '#/rekap' }
];

const ROUTES = [
    [/^\/?(beranda)?$/, () => ({ nav: 'beranda', render: renderBeranda })],
    [/^\/catat$/, () => ({ nav: 'catat', render: renderCatat })],
    [/^\/analisis$/, () => ({ nav: 'analisis', tab: 'bulan', render: renderAnalisis })],
    [/^\/rekap$/, () => ({ nav: 'analisis', tab: 'rekap', render: renderRekap })],
    [/^\/data\/menu$/, () => ({ nav: 'data', tab: 'menu', render: renderMenu })],
    [/^\/data\/kategori$/, () => ({ nav: 'data', tab: 'kategori', render: renderKategori })],
    [/^\/data\/cabang$/, () => ({ nav: 'data', tab: 'cabang', render: renderCabang })],
    [/^\/data\/admin$/, () => ({ nav: 'data', tab: 'admin', render: renderAdmin })],
    [/^\/tutorial$/, () => ({ nav: 'tutorial', render: renderTutorial })]
];

const state = { admin: null, cabangList: [], cabang: null };

/** Parameter setelah tanda tanya pada hash, misalnya #/catat?tanggal=2026-12-01. */
export function hashParams() {
    const q = location.hash.split('?')[1] || '';
    return Object.fromEntries(new URLSearchParams(q));
}

function resolveRoute() {
    const path = (location.hash || '#/beranda').slice(1).split('?')[0];
    for (const [pattern, build] of ROUTES) {
        const match = path.match(pattern);
        if (match) return build(match);
    }
    return null;
}

export function navigate(hash) {
    if (location.hash === hash) renderRoute();
    else location.hash = hash;
}

async function muatCabang() {
    state.cabangList = await api.get('/api/cabang');
    const simpan = getCabang();
    state.cabang = state.cabangList.find((c) => c.kodeCabang === simpan) || state.cabangList[0] || null;
    setCabang(state.cabang?.kodeCabang || '');
}

function renderShell(route) {
    const admin = state.admin;
    app.innerHTML = `
        <div class="shell">
            <aside class="side">
                <a class="brand" href="#/beranda" aria-label="Angkringan Pak Kece, ke beranda">
                    <span class="brand-mark">${icons.lampu}</span>
                    <span class="brand-text"><strong>Pak Kece</strong><span>Angkringan</span></span>
                </a>
                <label class="cabang-switch">
                    <span class="cabang-switch-icon">${icons.cabang}</span>
                    <select data-cabang aria-label="Pilih cabang">
                        ${state.cabangList.map((c) => `<option value="${esc(c.kodeCabang)}" ${c.kodeCabang === state.cabang?.kodeCabang ? 'selected' : ''}>${esc(c.namaCabang)}</option>`).join('')}
                        <option value="__kelola">+ Kelola cabang…</option>
                    </select>
                </label>
                <nav class="nav" aria-label="Menu utama">
                    ${NAV.map((n) => `
                        <a href="${n.href}" class="${n.key === route.nav ? 'active' : ''}" ${n.key === route.nav ? 'aria-current="page"' : ''}>
                            ${n.icon}<span>${esc(n.label)}</span>
                        </a>`).join('')}
                </nav>
                <div class="side-user">
                    <span class="avatar" aria-hidden="true">${esc(inisial(admin.namaLengkap))}</span>
                    <span class="side-user-name"><strong>${esc(admin.namaLengkap)}</strong><span>@${esc(admin.username)}</span></span>
                    <button type="button" class="icon-btn" data-logout title="Keluar" aria-label="Keluar">${icons.keluar}</button>
                </div>
            </aside>
            <main class="main">
                ${route.nav === 'data' || route.nav === 'analisis' ? `
                <nav class="tabs" aria-label="Sub menu">
                    ${(route.nav === 'data' ? DATA_TABS : ANALISIS_TABS).map((t) => `<a href="${t.href}" class="${t.key === route.tab ? 'active' : ''}">${esc(t.label)}</a>`).join('')}
                </nav>` : ''}
                <div class="page" id="page"></div>
            </main>
        </div>`;

    app.querySelector('[data-logout]').addEventListener('click', logout);
    const pilih = app.querySelector('[data-cabang]');
    pilih.addEventListener('change', () => {
        if (pilih.value === '__kelola') {
            pilih.value = state.cabang?.kodeCabang || '';
            navigate('#/data/cabang');
            return;
        }
        gantiCabang(pilih.value);
    });
    return app.querySelector('#page');
}

function gantiCabang(kode) {
    state.cabang = state.cabangList.find((c) => c.kodeCabang === kode) || state.cabang;
    setCabang(state.cabang?.kodeCabang || '');
    toast(`Sekarang di ${state.cabang.namaCabang}.`, 'info', { title: 'Ganti cabang' });
    renderRoute();
}

async function renderRoute() {
    if (!state.admin) return;
    const route = resolveRoute();
    if (!route) {
        navigate('#/beranda');
        return;
    }
    document.getElementById('modal-root').innerHTML = '';
    const page = renderShell(route);
    window.scrollTo(0, 0);
    try {
        await route.render(page, {
            admin: state.admin,
            cabang: state.cabang,
            cabangList: state.cabangList,
            navigate,
            params: hashParams(),
            // Dipanggil halaman Cabang setelah tambah/ubah/hapus agar pilihan cabang ikut diperbarui.
            muatUlangCabang: async (pakaiKode) => {
                if (pakaiKode) setCabang(pakaiKode);
                await muatCabang();
                renderRoute();
            }
        });
    } catch (err) {
        console.error(err);
    }
}

async function masuk(admin) {
    state.admin = admin;
    try {
        await muatCabang();
    } catch (err) {
        toast(err.message, 'error');
    }
    renderRoute();
}

function showLogin(message) {
    state.admin = null;
    document.getElementById('modal-root').innerHTML = '';
    renderLogin(app, {
        message,
        onSuccess: (admin) => {
            toast(`Selamat datang, ${admin.namaLengkap}!`);
            if (!location.hash || location.hash === '#/') location.hash = '#/beranda';
            masuk(admin);
        }
    });
}

async function logout() {
    const ok = await confirmDialog({ title: 'Keluar?', message: 'Data yang sudah disimpan tetap aman.', confirmLabel: 'Ya, keluar', danger: false });
    if (!ok) return;
    try {
        await api.post('/api/auth/logout', undefined, { skipAuthRedirect: true });
    } catch {
        // tetap keluar walau server tidak merespons
    }
    showLogin();
}

setUnauthorizedHandler((pesan) => {
    if (state.admin) showLogin(pesan || 'Sesi berakhir. Silakan login kembali.');
});

window.addEventListener('hashchange', renderRoute);

(async function start() {
    try {
        const admin = await api.get('/api/auth/me', { skipAuthRedirect: true });
        await masuk(admin);
    } catch {
        showLogin();
    }
})();
