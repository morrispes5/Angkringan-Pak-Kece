import { api } from '../api.js';
import { icons } from '../icons.js';
import { angka, esc } from '../format.js';
import { confirmDialog, empty, errorBox, field, loading, openModal, toast } from '../ui.js';

export async function renderKategori(page) {
    page.innerHTML = `
        <header class="page-head">
            <div><h1>Kategori</h1></div>
            <button type="button" class="btn btn-primary" data-add>${icons.plus}Tambah kategori</button>
        </header>
        <section class="card narrow" data-result>${loading()}</section>`;
    const result = page.querySelector('[data-result]');
    page.querySelector('[data-add]').addEventListener('click', () => openForm());

    async function load() {
        let kategori;
        let menus;
        try {
            [kategori, menus] = await Promise.all([api.get('/api/kategori'), api.get('/api/menu')]);
        } catch (err) {
            result.innerHTML = errorBox(err.message);
            return;
        }
        if (!kategori.length) {
            result.innerHTML = empty({ title: 'Belum ada kategori', icon: icons.kategori });
            return;
        }
        const jumlah = (nama) => menus.filter((m) => m.namaKategori === nama).length;
        const url = (k) => `/api/kategori/${encodeURIComponent(k.namaKategori)}`;
        result.innerHTML = `
            <ul class="simple-list">
                ${kategori.map((k, i) => `
                <li>
                    <span class="simple-list-main"><strong>${esc(k.namaKategori)}</strong><span class="muted">${angka(jumlah(k.namaKategori))} menu</span></span>
                    <span class="row-actions">
                        <button type="button" class="btn btn-ghost btn-sm" data-edit="${i}">${icons.edit}Ubah</button>
                        ${jumlah(k.namaKategori) ? '' : `<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-del="${i}" aria-label="Hapus ${esc(k.namaKategori)}">${icons.hapus}</button>`}
                    </span>
                </li>`).join('')}
            </ul>`;

        result.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () =>
            openForm(kategori[Number(b.dataset.edit)])));
        result.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
            const k = kategori[Number(b.dataset.del)];
            const ok = await confirmDialog({ title: `Hapus kategori ${k.namaKategori}?`, message: 'Kategori akan dihapus.', confirmLabel: 'Hapus' });
            if (!ok) return;
            try {
                await api.del(url(k));
                toast(`Kategori ${k.namaKategori} dihapus.`);
                load();
            } catch (err) {
                toast(err.message, 'error');
            }
        }));
    }

    function openForm(k = null) {
        openModal({
            title: k ? `Ubah ${k.namaKategori}` : 'Tambah kategori',
            submitLabel: k ? 'Simpan' : 'Tambah',
            body: field({ name: 'namaKategori', label: 'Nama kategori', value: k?.namaKategori || '', attrs: 'maxlength="50" placeholder="Sate & Lauk"' }),
            onSubmit: async (form) => {
                const body = { namaKategori: form.namaKategori.value.trim() };
                const saved = k ? await api.put(`/api/kategori/${encodeURIComponent(k.namaKategori)}`, body) : await api.post('/api/kategori', body);
                toast(`Kategori ${saved.namaKategori} ${k ? 'diperbarui' : 'ditambahkan'}.`);
                load();
            }
        });
    }

    load();
}
