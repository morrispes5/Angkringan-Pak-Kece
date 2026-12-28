import { api, query } from '../api.js';
import { icons } from '../icons.js';
import { gambar } from '../gambar.js';
import { addDays, angka, esc, rupiah, tanggalHari, today } from '../format.js';
import { confirmDialog, empty, errorBox, loading, setLoading, toast } from '../ui.js';

const nilai = (input) => {
    const n = Number(input?.value);
    return Number.isFinite(n) && n > 0 ? n : 0;
};

export async function renderCatat(page, { params, cabang }) {
    const hariIni = today();
    let tanggal = params.tanggal && params.tanggal <= hariIni ? params.tanggal : hariIni;
    await muat();

    async function muat() {
        page.innerHTML = loading();
        let d;
        try {
            d = await api.get(`/api/harian${query({ tanggal })}`);
        } catch (err) {
            page.innerHTML = errorBox(err.message);
            return;
        }
        tampil(d);
    }

    function tampil(d) {
        const kosong = (v) => (d.sudahDicatat || Number(v) > 0 ? Number(v) : '');
        // Yang diisi: bawa & sisa (seperti Excel pengelola). Laku = bawa − sisa, dihitung sendiri.
        const sisaAwal = (it) => (d.sudahDicatat || Number(it.bawa) > 0 ? Math.max(0, Number(it.bawa) - Number(it.laku)) : '');
        page.innerHTML = `
            <header class="page-head">
                <div>
                    <p class="eyebrow">${esc(cabang?.namaCabang || '')}</p>
                    <h1>Catat Harian</h1>
                </div>
                <div class="date-nav">
                    <button type="button" class="icon-btn" data-geser="-1" aria-label="Hari sebelumnya">${icons.kiri}</button>
                    <label class="date-pick">
                        ${icons.kalender}
                        <span>${esc(tanggalHari(d.tanggal))}</span>
                        <input type="date" data-tanggal value="${d.tanggal}" max="${hariIni}" aria-label="Pilih tanggal">
                    </label>
                    <button type="button" class="icon-btn" data-geser="1" aria-label="Hari berikutnya" ${d.tanggal >= hariIni ? 'disabled' : ''}>${icons.kanan}</button>
                    <span class="badge ${d.sudahDicatat ? 'badge-ok' : 'badge-soft'}">${d.sudahDicatat ? `${icons.cek}Tersimpan` : 'Belum dicatat'}</span>
                </div>
            </header>

            ${d.items.length ? '' : empty({ title: 'Belum ada menu', action: '<a class="btn btn-primary" href="#/data/menu">Tambah menu</a>' })}

            <form class="catat" novalidate>
                <div class="menu-grid">
                    ${d.items.map((it) => `
                    <article class="menu-card" data-kode="${esc(it.kodeMenu)}">
                        <div class="menu-pic">${gambar(it.gambar)}</div>
                        <h3>${esc(it.namaMenu)}</h3>
                        <p class="menu-price">${rupiah(it.hargaJual)} <span>· untung ${rupiah(it.untungPerPorsi)}</span></p>
                        <div class="qty-grid">
                            ${stepper('bawa', 'Bawa', kosong(it.bawa), it.namaMenu)}
                            ${stepper('sisa', 'Sisa', sisaAwal(it), it.namaMenu)}
                        </div>
                        <div class="menu-foot">
                            <span class="laku-auto" data-laku></span>
                            <span class="untung" data-untung></span>
                        </div>
                    </article>`).join('')}
                </div>

                <section class="card uang">
                    <div class="uang-grid">
                        ${uang('upahHarian', 'Upah harian', d.upahHarian)}
                        ${uang('pengeluaranLain', 'Pengeluaran lain', Number(d.pengeluaranLain) || '')}
                        <div class="field">
                            <label for="f-keteranganLain">Untuk apa</label>
                            <input class="input" id="f-keteranganLain" name="keteranganLain" maxlength="100" placeholder="Beli areng" value="${esc(d.keteranganLain || '')}">
                        </div>
                    </div>
                    <details class="cek-detail" ${d.uangQris != null || d.uangTunai != null ? 'open' : ''}>
                        <summary>${icons.kanan}Cocokkan uang masuk (QRIS + tunai) <span class="muted">· boleh dilewati</span></summary>
                        <div class="uang-grid">
                            ${uang('uangQris', 'Uang QRIS', d.uangQris ?? '')}
                            ${uang('uangTunai', 'Uang tunai', d.uangTunai ?? '')}
                            <div class="cek-uang" data-cek-uang></div>
                        </div>
                    </details>
                </section>

                <div class="sumbar">
                    <div class="sumbar-nums">
                        <div><span>Bawa</span><strong data-t="bawa">0</strong></div>
                        <div><span>Sisa dibalikin</span><strong data-t="sisa">0</strong></div>
                        <div><span>Laku</span><strong data-t="laku">0</strong></div>
                        <div><span>Setor ke pusat</span><strong data-t="setor">Rp0</strong></div>
                        <div class="big"><span data-label-bersih>Untung bersih</span><strong data-t="bersih">Rp0</strong></div>
                    </div>
                    <div class="sumbar-actions">
                        ${d.sudahDicatat ? `<button type="button" class="btn btn-danger-ghost" data-hapus title="Hapus catatan hari ini">${icons.hapus}<span class="sr-only">Hapus</span></button>` : ''}
                        <button type="submit" class="btn btn-primary btn-lg" data-simpan>${icons.simpan}Simpan</button>
                    </div>
                </div>
            </form>`;

        const form = page.querySelector('form');
        const kartu = [...form.querySelectorAll('.menu-card')].map((el) => ({
            el,
            item: d.items.find((i) => i.kodeMenu === el.dataset.kode),
            bawa: el.querySelector('[name=bawa]'),
            sisa: el.querySelector('[name=sisa]')
        }));
        const lakuDari = (k) => Math.max(0, nilai(k.bawa) - nilai(k.sisa));

        function hitung() {
            let bawa = 0, laku = 0, sisa = 0, setor = 0, untung = 0, omzet = 0, salah = false;
            kartu.forEach((k) => {
                const b = nilai(k.bawa);
                const s = nilai(k.sisa);
                const lebih = s > b;
                salah ||= lebih;
                k.sisa.classList.toggle('is-invalid', lebih);
                k.el.classList.toggle('isi', b > 0);
                const l = lebih ? 0 : b - s;
                const u = l * Number(k.item.untungPerPorsi);
                k.el.querySelector('[data-laku]').innerHTML = lebih
                    ? `<span class="neg">Sisa lebih dari bawa</span>`
                    : b > 0 ? `Laku <strong>${angka(l)}</strong>` : '';
                k.el.querySelector('[data-untung]').textContent = l > 0 && !lebih ? `+${rupiah(u)}` : '';
                bawa += b; laku += l; sisa += lebih ? 0 : s;
                setor += l * Number(k.item.hargaBeli);
                omzet += l * Number(k.item.hargaJual);
                untung += u;
            });
            // Tidak bawa apa-apa = libur: penjaga juga libur, jadi upah tidak dihitung.
            const libur = bawa === 0;
            const keluar = libur ? 0 : nilai(form.upahHarian) + nilai(form.pengeluaranLain);
            const bersih = untung - keluar;
            form.querySelector('[data-label-bersih]').textContent = libur ? 'Libur, upah tidak dihitung' : 'Untung bersih';
            const t = (k, v) => { form.querySelector(`[data-t=${k}]`).textContent = v; };
            t('bawa', angka(bawa)); t('laku', angka(laku)); t('sisa', angka(sisa)); t('setor', rupiah(setor));
            t('bersih', rupiah(bersih));
            form.querySelector('[data-t=bersih]').classList.toggle('neg', bersih < 0);

            const masuk = nilai(form.uangQris) + nilai(form.uangTunai);
            const cek = form.querySelector('[data-cek-uang]');
            if (masuk === 0) {
                cek.innerHTML = `<span class="muted">Harusnya ada ${rupiah(omzet)}</span>`;
            } else if (masuk === omzet) {
                cek.innerHTML = `<span class="ok">${icons.cek}Pas ${rupiah(masuk)}</span>`;
            } else {
                const selisih = masuk - omzet;
                cek.innerHTML = `<span class="${selisih < 0 ? 'neg' : 'ok'}">${selisih < 0 ? 'Kurang' : 'Lebih'} ${rupiah(Math.abs(selisih))}</span>`;
            }
            const simpan = form.querySelector('[data-simpan]');
            simpan.disabled = salah || libur;
            simpan.title = libur ? 'Isi bawa dulu. Kalau hari ini libur, tidak perlu disimpan.' : '';
        }

        form.addEventListener('input', hitung);
        form.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-step]');
            if (!btn) return;
            const input = btn.parentElement.querySelector('input');
            input.value = Math.max(0, nilai(input) + Number(btn.dataset.step)) || '';
            hitung();
        });
        // Enter pindah ke kotak berikutnya, bukan langsung menyimpan.
        form.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
            e.preventDefault();
            const semua = [...form.querySelectorAll('input')];
            semua[semua.indexOf(e.target) + 1]?.focus();
        });
        hitung();

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = form.querySelector('[data-simpan]');
            const angkaAtauNull = (input) => (input.value === '' ? null : Number(input.value));
            const body = {
                tanggal: d.tanggal,
                items: kartu.map((k) => ({ kodeMenu: k.item.kodeMenu, bawa: nilai(k.bawa), laku: lakuDari(k) })),
                uangQris: angkaAtauNull(form.uangQris),
                uangTunai: angkaAtauNull(form.uangTunai),
                upahHarian: nilai(form.upahHarian),
                pengeluaranLain: nilai(form.pengeluaranLain),
                keteranganLain: form.keteranganLain.value.trim()
            };
            setLoading(btn, true);
            try {
                const hasil = await api.put('/api/harian', body);
                toast(`Untung bersih ${rupiah(hasil.ringkasan.untungBersih)}.`, 'success', { title: 'Tersimpan' });
                tampil(hasil);
            } catch (err) {
                setLoading(btn, false);
                toast(err.message, 'error');
            }
        });

        form.querySelector('[data-hapus]')?.addEventListener('click', async () => {
            const ok = await confirmDialog({
                title: 'Hapus catatan hari ini?',
                message: tanggalHari(d.tanggal),
                confirmLabel: 'Hapus'
            });
            if (!ok) return;
            try {
                await api.del(`/api/harian${query({ tanggal: d.tanggal })}`);
                toast('Catatan dihapus.');
                muat();
            } catch (err) {
                toast(err.message, 'error');
            }
        });

        const pindah = (tgl) => {
            if (!tgl || tgl > hariIni) return;
            tanggal = tgl;
            history.replaceState(null, '', `#/catat?tanggal=${tgl}`);
            muat();
        };
        page.querySelectorAll('[data-geser]').forEach((b) => b.addEventListener('click', () =>
            pindah(addDays(d.tanggal, Number(b.dataset.geser)))));
        const inputTanggal = page.querySelector('[data-tanggal]');
        inputTanggal.addEventListener('change', (e) => pindah(e.target.value));
        inputTanggal.addEventListener('click', () => { try { inputTanggal.showPicker(); } catch { /* browser lama */ } });
    }
}

function stepper(name, label, value, menu) {
    return `
        <div class="qty">
            <span class="qty-label">${label}</span>
            <div class="stepper">
                <button type="button" data-step="-1" tabindex="-1" aria-label="Kurangi ${label.toLowerCase()} ${esc(menu)}">${icons.minus}</button>
                <input name="${name}" type="number" inputmode="numeric" min="0" max="100000" placeholder="0" value="${value}" aria-label="${label} ${esc(menu)}">
                <button type="button" data-step="1" tabindex="-1" aria-label="Tambah ${label.toLowerCase()} ${esc(menu)}">${icons.plus}</button>
            </div>
        </div>`;
}

function uang(name, label, value) {
    const v = value === '' || value === null || value === undefined ? '' : Number(value);
    return `
        <div class="field">
            <label for="f-${name}">${label}</label>
            <div class="input-prefix"><span>Rp</span>
                <input class="input" id="f-${name}" name="${name}" type="number" inputmode="numeric" min="0" step="500" placeholder="0" value="${v}">
            </div>
        </div>`;
}
