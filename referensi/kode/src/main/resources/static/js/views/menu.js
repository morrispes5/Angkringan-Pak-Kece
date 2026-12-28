import { api } from '../api.js';
import { icons } from '../icons.js';
import { GAMBAR, gambar } from '../gambar.js';
import { esc, rupiah } from '../format.js';
import { confirmDialog, empty, errorBox, field, loading, openModal, toast } from '../ui.js';

export async function renderMenu(page) {
    page.innerHTML = `
        <header class="page-head">
            <div><h1>Menu</h1></div>
            <button type="button" class="btn btn-primary" data-add>${icons.plus}Tambah menu</button>
        </header>
        <div data-result>${loading()}</div>`;
    const result = page.querySelector('[data-result]');
    let kategori = [];
    let menus = [];
    page.querySelector('[data-add]').addEventListener('click', () => openForm());

    async function load() {
        try {
            [menus, kategori] = await Promise.all([api.get('/api/menu'), api.get('/api/kategori')]);
        } catch (err) {
            result.innerHTML = errorBox(err.message);
            return;
        }
        if (!menus.length) {
            result.innerHTML = empty({
                title: 'Belum ada menu',
                action: kategori.length
                    ? `<button type="button" class="btn btn-primary" data-add-empty>${icons.plus}Tambah menu</button>`
                    : `<a class="btn btn-primary" href="#/data/kategori">${icons.plus}Buat kategori dulu</a>`
            });
            result.querySelector('[data-add-empty]')?.addEventListener('click', () => openForm());
            return;
        }
        result.innerHTML = `
            <div class="menu-list">
                ${menus.map((m) => `
                <article class="card menu-row">
                    <span class="pic-md">${gambar(m.gambar)}</span>
                    <div class="menu-row-name">
                        <strong>${esc(m.namaMenu)}</strong>
                        <span class="muted">${esc(m.kodeMenu)} · ${esc(m.namaKategori)}</span>
                    </div>
                    <dl class="menu-row-prices">
                        <div><dt>Jual</dt><dd>${rupiah(m.hargaJual)}</dd></div>
                        <div><dt>Setor</dt><dd>${rupiah(m.hargaBeli)}</dd></div>
                        <div><dt>Untung</dt><dd class="ok">${rupiah(m.untungPerPorsi)}</dd></div>
                    </dl>
                    <div class="row-actions">
                        <button type="button" class="btn btn-ghost btn-sm" data-edit="${esc(m.kodeMenu)}">${icons.edit}Ubah</button>
                        ${m.pernahDijual ? '' : `<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-del="${esc(m.kodeMenu)}" aria-label="Hapus ${esc(m.namaMenu)}">${icons.hapus}</button>`}
                    </div>
                </article>`).join('')}
            </div>`;

        const cari = (kode) => menus.find((m) => m.kodeMenu === kode);
        result.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openForm(cari(b.dataset.edit))));
        result.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
            const m = cari(b.dataset.del);
            const ok = await confirmDialog({ title: `Hapus ${m.namaMenu}?`, message: `${m.kodeMenu} · ${m.namaKategori}`, confirmLabel: 'Hapus menu' });
            if (!ok) return;
            try {
                await api.del(`/api/menu/${encodeURIComponent(m.kodeMenu)}`);
                toast(`${m.namaMenu} dihapus.`);
                load();
            } catch (err) {
                toast(err.message, 'error');
            }
        }));
    }

    async function openForm(menu = null) {
        if (!kategori.length) {
            toast('Buat kategori menu terlebih dahulu.', 'error');
            return;
        }
        let kode = menu?.kodeMenu || '';
        if (!menu) {
            try {
                kode = (await api.get('/api/menu/kode-berikutnya')).kodeMenu;
            } catch {
                kode = '';
            }
        }
        const pilihGambar = menu?.gambar || 'lainnya';
        openModal({
            title: menu ? `Ubah ${menu.namaMenu}` : 'Tambah menu',
            submitLabel: menu ? 'Simpan' : 'Tambah',
            body: `
                <div class="field">
                    <span class="label">Gambar</span>
                    <div class="pic-picker">
                        ${Object.entries(GAMBAR).map(([k, g]) => `
                        <label title="${esc(g.label)}">
                            <input type="radio" name="gambar" value="${k}" ${k === pilihGambar ? 'checked' : ''}>
                            <span>${g.svg}</span>
                        </label>`).join('')}
                    </div>
                </div>
                <div class="grid grid-2">
                    ${field({ name: 'kodeMenu', label: 'Kode', value: kode, attrs: `maxlength="20" ${menu ? 'readonly' : ''}` })}
                    <div class="field">
                        <label for="f-namaKategori">Kategori</label>
                        <select class="select" id="f-namaKategori" name="namaKategori">
                            ${kategori.map((k) => `<option value="${esc(k.namaKategori)}" ${menu?.namaKategori === k.namaKategori ? 'selected' : ''}>${esc(k.namaKategori)}</option>`).join('')}
                        </select>
                        <span class="field-error" data-error-for="namaKategori"></span>
                    </div>
                </div>
                ${field({ name: 'namaMenu', label: 'Nama menu', value: menu?.namaMenu || '', attrs: 'maxlength="100" placeholder="Sate"' })}
                <div class="grid grid-2">
                    ${field({ name: 'hargaJual', label: 'Harga jual', type: 'number', prefix: 'Rp', value: menu ? Number(menu.hargaJual) : '', attrs: 'min="0" step="500" inputmode="numeric" placeholder="3000"' })}
                    ${field({ name: 'hargaBeli', label: 'Setor ke pusat', type: 'number', prefix: 'Rp', value: menu ? Number(menu.hargaBeli) : '', attrs: 'min="0" step="500" inputmode="numeric" placeholder="2000"' })}
                </div>
                <div class="untung-preview" data-preview></div>`,
            onOpen: (form) => {
                const preview = form.querySelector('[data-preview]');
                const update = () => {
                    const beli = Number(form.hargaBeli.value);
                    const jual = Number(form.hargaJual.value);
                    if (!form.hargaBeli.value || !form.hargaJual.value) {
                        preview.innerHTML = '';
                    } else if (jual < beli) {
                        preview.innerHTML = `<span class="neg">Harga jual lebih kecil dari setor</span>`;
                    } else {
                        preview.innerHTML = `Untung <strong class="ok">${rupiah(jual - beli)}</strong> / porsi`;
                    }
                };
                form.hargaBeli.addEventListener('input', update);
                form.hargaJual.addEventListener('input', update);
                update();
            },
            onSubmit: async (form) => {
                const body = {
                    kodeMenu: form.kodeMenu.value.trim(),
                    namaKategori: form.namaKategori.value,
                    namaMenu: form.namaMenu.value.trim(),
                    hargaBeli: form.hargaBeli.value === '' ? null : Number(form.hargaBeli.value),
                    hargaJual: form.hargaJual.value === '' ? null : Number(form.hargaJual.value),
                    gambar: form.gambar.value
                };
                const saved = menu
                    ? await api.put(`/api/menu/${encodeURIComponent(menu.kodeMenu)}`, body)
                    : await api.post('/api/menu', body);
                toast(`${saved.namaMenu} ${menu ? 'diperbarui' : 'ditambahkan'}.`);
                load();
            }
        });
    }

    load();
}
