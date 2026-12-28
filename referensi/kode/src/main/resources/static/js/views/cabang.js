import { api } from '../api.js';
import { icons } from '../icons.js';
import { angka, esc, rupiah } from '../format.js';
import { confirmDialog, field, openModal, toast } from '../ui.js';

export async function renderCabang(page, { cabang: aktif, cabangList, muatUlangCabang }) {
    page.innerHTML = `
        <header class="page-head">
            <div><h1>Cabang</h1></div>
            <button type="button" class="btn btn-primary" data-add>${icons.plus}Tambah cabang</button>
        </header>
        <div class="cabang-grid">
            ${cabangList.map((c) => `
            <article class="card cabang-card ${c.kodeCabang === aktif?.kodeCabang ? 'aktif' : ''}">
                <div class="cabang-top">
                    <span class="cabang-icon">${icons.cabang}</span>
                    <span class="badge badge-soft">${esc(c.kodeCabang)}</span>
                    ${c.kodeCabang === aktif?.kodeCabang ? `<span class="badge badge-ok">${icons.cek}Dipakai</span>` : ''}
                </div>
                <h3>${esc(c.namaCabang)}</h3>
                <p class="muted">${esc(c.alamat)}</p>
                <dl class="mini-dl">
                    <div><dt>Upah harian</dt><dd>${rupiah(c.upahHarian)}</dd></div>
                    <div><dt>Hari dicatat</dt><dd>${angka(c.jumlahHari)}</dd></div>
                </dl>
                <div class="row-actions">
                    ${c.kodeCabang === aktif?.kodeCabang ? '' : `<button type="button" class="btn btn-primary btn-sm" data-pakai="${esc(c.kodeCabang)}">Pakai</button>`}
                    <button type="button" class="btn btn-ghost btn-sm" data-edit="${esc(c.kodeCabang)}">${icons.edit}Ubah</button>
                    ${cabangList.length > 1 && c.jumlahHari === 0 ? `<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-del="${esc(c.kodeCabang)}" aria-label="Hapus ${esc(c.namaCabang)}">${icons.hapus}</button>` : ''}
                </div>
            </article>`).join('')}
        </div>`;

    const cari = (kode) => cabangList.find((c) => c.kodeCabang === kode);
    page.querySelector('[data-add]').addEventListener('click', () => openForm());
    page.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openForm(cari(b.dataset.edit))));
    page.querySelectorAll('[data-pakai]').forEach((b) => b.addEventListener('click', () => {
        toast(`Sekarang di ${cari(b.dataset.pakai).namaCabang}.`, 'info', { title: 'Ganti cabang' });
        muatUlangCabang(b.dataset.pakai);
    }));
    page.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        const c = cari(b.dataset.del);
        const ok = await confirmDialog({ title: `Hapus ${c.namaCabang}?`, message: c.alamat, confirmLabel: 'Hapus cabang' });
        if (!ok) return;
        try {
            await api.del(`/api/cabang/${encodeURIComponent(c.kodeCabang)}`);
            toast(`${c.namaCabang} dihapus.`);
            muatUlangCabang(c.kodeCabang === aktif?.kodeCabang ? '' : aktif?.kodeCabang);
        } catch (err) {
            toast(err.message, 'error');
        }
    }));

    function openForm(c = null) {
        openModal({
            title: c ? `Ubah ${c.namaCabang}` : 'Tambah cabang',
            submitLabel: c ? 'Simpan' : 'Tambah',
            body: `
                <div class="grid grid-2">
                    ${field({ name: 'kodeCabang', label: 'Kode', value: c?.kodeCabang || '', hint: '2–5 huruf/angka', attrs: `maxlength="5" placeholder="BSD" autocapitalize="characters" ${c ? 'readonly' : ''}` })}
                    ${field({ name: 'upahHarian', label: 'Upah harian', type: 'number', prefix: 'Rp', value: c ? Number(c.upahHarian) : 50000, attrs: 'min="0" step="1000" inputmode="numeric"' })}
                </div>
                ${field({ name: 'namaCabang', label: 'Nama cabang', value: c?.namaCabang || '', attrs: 'maxlength="100" placeholder="Cabang BSD"' })}
                ${field({ name: 'alamat', label: 'Alamat', value: c?.alamat || '', attrs: 'maxlength="200" placeholder="Jl. ..., Tangerang Selatan"' })}`,
            onSubmit: async (form) => {
                const body = {
                    kodeCabang: form.kodeCabang.value.trim().toUpperCase(),
                    namaCabang: form.namaCabang.value.trim(),
                    alamat: form.alamat.value.trim(),
                    upahHarian: form.upahHarian.value === '' ? null : Number(form.upahHarian.value)
                };
                const saved = c
                    ? await api.put(`/api/cabang/${encodeURIComponent(c.kodeCabang)}`, body)
                    : await api.post('/api/cabang', body);
                toast(`${saved.namaCabang} ${c ? 'diperbarui' : 'ditambahkan'}.`);
                muatUlangCabang(aktif?.kodeCabang);
            }
        });
    }
}
