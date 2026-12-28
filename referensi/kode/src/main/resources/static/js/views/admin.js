import { api } from '../api.js';
import { icons } from '../icons.js';
import { angka, esc, inisial } from '../format.js';
import { confirmDialog, errorBox, field, loading, openModal, toast } from '../ui.js';

export async function renderAdmin(page, { admin: current }) {
    page.innerHTML = `
        <header class="page-head">
            <div><h1>Admin</h1></div>
            <button type="button" class="btn btn-primary" data-add>${icons.plus}Tambah admin</button>
        </header>
        <section class="card narrow" data-result>${loading()}</section>`;
    const result = page.querySelector('[data-result]');
    page.querySelector('[data-add]').addEventListener('click', () => openForm());

    async function load() {
        let admins;
        try {
            admins = await api.get('/api/admin');
        } catch (err) {
            result.innerHTML = errorBox(err.message);
            return;
        }
        result.innerHTML = `
            <ul class="simple-list">
                ${admins.map((a) => `
                <li>
                    <span class="avatar">${esc(inisial(a.namaLengkap))}</span>
                    <span class="simple-list-main">
                        <strong>${esc(a.namaLengkap)} ${a.username === current.username ? '<span class="badge badge-ok">Anda</span>' : ''}</strong>
                        <span class="muted">@${esc(a.username)} · ${angka(a.jumlahCatatan)} hari dicatat</span>
                    </span>
                    <span class="row-actions">
                        <button type="button" class="btn btn-ghost btn-sm" data-edit="${esc(a.username)}">${icons.edit}Ubah</button>
                        ${a.username === current.username || a.jumlahCatatan > 0 ? '' : `<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-del="${esc(a.username)}" aria-label="Hapus ${esc(a.username)}">${icons.hapus}</button>`}
                    </span>
                </li>`).join('')}
            </ul>`;

        const cari = (u) => admins.find((a) => a.username === u);
        result.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openForm(cari(b.dataset.edit))));
        result.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
            const a = cari(b.dataset.del);
            const ok = await confirmDialog({ title: `Hapus admin @${a.username}?`, message: a.namaLengkap, confirmLabel: 'Hapus admin' });
            if (!ok) return;
            try {
                await api.del(`/api/admin/${encodeURIComponent(a.username)}`);
                toast(`Admin @${a.username} dihapus.`);
                load();
            } catch (err) {
                toast(err.message, 'error');
            }
        }));
    }

    function openForm(a = null) {
        openModal({
            title: a ? `Ubah @${a.username}` : 'Tambah admin',
            submitLabel: a ? 'Simpan' : 'Tambah',
            body: `
                ${field({ name: 'username', label: 'Username', value: a?.username || '', hint: a ? '' : 'Tanpa spasi', attrs: `maxlength="50" autocomplete="off" autocapitalize="none" spellcheck="false" ${a ? 'readonly' : ''}` })}
                ${field({ name: 'namaLengkap', label: 'Nama lengkap', value: a?.namaLengkap || '', attrs: 'maxlength="100" autocomplete="off"' })}
                ${field({ name: 'password', label: a ? 'Password baru (boleh kosong)' : 'Password', type: 'password', hint: 'Minimal 6 karakter', attrs: 'maxlength="100" autocomplete="new-password"' })}`,
            onSubmit: async (form) => {
                const body = {
                    username: form.username.value.trim(),
                    namaLengkap: form.namaLengkap.value.trim(),
                    password: form.password.value
                };
                const saved = a
                    ? await api.put(`/api/admin/${encodeURIComponent(a.username)}`, body)
                    : await api.post('/api/admin', body);
                if (a && a.username === current.username) current.namaLengkap = saved.namaLengkap;
                toast(`Admin @${saved.username} ${a ? 'diperbarui' : 'ditambahkan'}.`);
                load();
            }
        });
    }

    load();
}
