import { api, downloadFile, query } from '../api.js';
import { icons } from '../icons.js';
import { gambar } from '../gambar.js';
import { angka, esc, rupiah, today } from '../format.js';
import { errorBox, loading, setLoading, toast } from '../ui.js';

const PERIODE = [
    { key: 'harian', label: 'Harian' },
    { key: 'mingguan', label: 'Mingguan' },
    { key: 'bulanan', label: 'Bulanan' },
    { key: 'tahunan', label: 'Tahunan' }
];
const KOLOM_PERIODE = { harian: 'Tanggal', mingguan: 'Minggu', bulanan: 'Bulan', tahunan: 'Tahun' };

// Pilihan terakhir diingat selama aplikasi terbuka.
const pilihan = { periode: 'harian', bulan: today().slice(0, 7), tahun: today().slice(0, 4) };

function rentang() {
    if (pilihan.periode === 'harian' || pilihan.periode === 'mingguan') {
        const [y, m] = pilihan.bulan.split('-').map(Number);
        const akhir = new Date(y, m, 0).getDate();
        return { dari: `${pilihan.bulan}-01`, sampai: `${pilihan.bulan}-${String(akhir).padStart(2, '0')}` };
    }
    if (pilihan.periode === 'bulanan') {
        return { dari: `${pilihan.tahun}-01-01`, sampai: `${pilihan.tahun}-12-31` };
    }
    return {};
}

export async function renderRekap(page, { cabang }) {
    const tahunIni = Number(today().slice(0, 4));
    page.innerHTML = `
        <header class="page-head">
            <div>
                <p class="eyebrow">${esc(cabang?.namaCabang || '')}</p>
                <h1>Rekap Untung</h1>
            </div>
            <button type="button" class="btn btn-excel" data-excel>${icons.excel}Download Excel</button>
        </header>
        <div class="toolbar">
            <div class="segmented" role="tablist">
                ${PERIODE.map((p) => `<button type="button" role="tab" data-periode="${p.key}">${p.label}</button>`).join('')}
            </div>
            <input type="month" class="input input-auto" data-bulan max="${today().slice(0, 7)}" aria-label="Pilih bulan">
            <select class="select input-auto" data-tahun aria-label="Pilih tahun">
                ${Array.from({ length: 6 }, (_, i) => tahunIni - i).map((t) => `<option value="${t}">${t}</option>`).join('')}
            </select>
        </div>
        <div class="stack" data-hasil></div>`;

    const hasil = page.querySelector('[data-hasil]');
    const inputBulan = page.querySelector('[data-bulan]');
    const inputTahun = page.querySelector('[data-tahun]');

    function aturToolbar() {
        page.querySelectorAll('[data-periode]').forEach((b) => {
            const aktif = b.dataset.periode === pilihan.periode;
            b.classList.toggle('active', aktif);
            b.setAttribute('aria-selected', String(aktif));
        });
        inputBulan.hidden = !['harian', 'mingguan'].includes(pilihan.periode);
        inputTahun.hidden = pilihan.periode !== 'bulanan';
        inputBulan.value = pilihan.bulan;
        inputTahun.value = pilihan.tahun;
    }

    async function muat() {
        aturToolbar();
        hasil.innerHTML = loading();
        let r;
        try {
            r = await api.get(`/api/rekap${query({ periode: pilihan.periode, ...rentang() })}`);
        } catch (err) {
            hasil.innerHTML = errorBox(err.message);
            return;
        }
        tampil(r);
    }

    function tampil(r) {
        const t = r.total;
        const neg = (v) => (Number(v) < 0 ? 'neg' : '');
        hasil.innerHTML = `
            <section class="stat-row stat-row-4">
                <div class="stat stat-main"><span class="stat-label">Untung bersih</span><strong class="stat-value ${neg(t.untungBersih)}">${rupiah(t.untungBersih)}</strong><span class="stat-sub">${angka(t.hariDicatat)} hari dicatat</span></div>
                <div class="stat"><span class="stat-label">Laku</span><strong class="stat-value">${angka(t.laku)}</strong><span class="stat-sub">dari ${angka(t.bawa)} bawa</span></div>
                <div class="stat"><span class="stat-label">Sisa dibalikin</span><strong class="stat-value">${angka(t.sisa)}</strong><span class="stat-sub">porsi</span></div>
                <div class="stat"><span class="stat-label">Setor ke pusat</span><strong class="stat-value">${rupiah(t.setor)}</strong><span class="stat-sub">upah ${rupiah(t.upah)} · lain ${rupiah(t.pengeluaranLain)}</span></div>
            </section>

            <section class="card">
                <div class="card-head"><h2>Rekap ${esc(PERIODE.find((p) => p.key === r.periode.toLowerCase())?.label.toLowerCase() || '')}</h2></div>
                ${r.baris.length ? `
                <div class="table-wrap">
                    <table class="table sheet">
                        <thead><tr>
                            <th class="c">No</th><th>${KOLOM_PERIODE[pilihan.periode]}</th>
                            ${pilihan.periode === 'harian' ? '' : '<th class="r">Hari</th>'}
                            <th class="r">Bawa</th><th class="r">Laku</th><th class="r">Sisa</th>
                            <th class="r">Setor</th><th class="r">Untung barang</th>
                            <th class="r">Uang masuk</th><th class="r">Upah</th><th class="r" title="Beli es, areng, plastik, dll.">Pengeluaran lain</th><th class="r">Untung bersih</th>
                        </tr></thead>
                        <tbody>${r.baris.map((b, i) => {
                            const x = b.ringkasan;
                            const kosong = x.hariDicatat === 0;
                            return `<tr class="${kosong ? 'dim' : ''} ${pilihan.periode === 'harian' ? 'row-link' : ''}" ${pilihan.periode === 'harian' ? `data-tanggal="${b.mulai}"` : ''}>
                                <td class="c muted">${i + 1}</td>
                                <td class="nowrap">${esc(b.label)}</td>
                                ${pilihan.periode === 'harian' ? '' : `<td class="r num">${angka(x.hariDicatat)}</td>`}
                                <td class="r num">${angka(x.bawa)}</td>
                                <td class="r num">${angka(x.laku)}</td>
                                <td class="r num">${angka(x.sisa)}</td>
                                <td class="r num">${rupiah(x.setor)}</td>
                                <td class="r num">${rupiah(x.untungBarang)}</td>
                                <td class="r num">${rupiah(x.uangMasuk)}</td>
                                <td class="r num">${rupiah(x.upah)}</td>
                                <td class="r num">${Number(x.pengeluaranLain) ? rupiah(x.pengeluaranLain) : '<span class="muted">-</span>'}</td>
                                <td class="r num strong ${neg(x.untungBersih)}">${rupiah(x.untungBersih)}</td>
                            </tr>`;
                        }).join('')}</tbody>
                        <tfoot><tr>
                            <td></td><td>TOTAL</td>
                            ${pilihan.periode === 'harian' ? '' : `<td class="r num">${angka(t.hariDicatat)}</td>`}
                            <td class="r num">${angka(t.bawa)}</td>
                            <td class="r num">${angka(t.laku)}</td>
                            <td class="r num">${angka(t.sisa)}</td>
                            <td class="r num">${rupiah(t.setor)}</td>
                            <td class="r num">${rupiah(t.untungBarang)}</td>
                            <td class="r num">${rupiah(t.uangMasuk)}</td>
                            <td class="r num">${rupiah(t.upah)}</td>
                            <td class="r num">${rupiah(t.pengeluaranLain)}</td>
                            <td class="r num ${neg(t.untungBersih)}">${rupiah(t.untungBersih)}</td>
                        </tr></tfoot>
                    </table>
                </div>` : `<div class="empty-mini">Belum ada catatan di periode ini.</div>`}
            </section>

            ${r.perMenu.some((m) => m.bawa > 0) ? `
            <section class="card">
                <div class="card-head"><h2>Per menu</h2></div>
                <div class="table-wrap">
                    <table class="table sheet">
                        <thead><tr>
                            <th>Menu</th><th class="r">Harga jual</th><th class="r">Setor / porsi</th>
                            <th class="r">Bawa</th><th class="r">Laku</th><th class="r">Sisa</th>
                            <th class="r">Total setor</th><th class="r">Total untung</th>
                        </tr></thead>
                        <tbody>${r.perMenu.map((m) => `
                            <tr class="${m.bawa === 0 ? 'dim' : ''}">
                                <td><span class="menu-cell"><span class="pic-sm">${gambar(m.gambar)}</span>${esc(m.namaMenu)}</span></td>
                                <td class="r num">${rupiah(m.hargaJual)}</td>
                                <td class="r num">${rupiah(m.hargaBeli)}</td>
                                <td class="r num">${angka(m.bawa)}</td>
                                <td class="r num">${angka(m.laku)}</td>
                                <td class="r num">${angka(m.sisa)}</td>
                                <td class="r num">${rupiah(m.setor)}</td>
                                <td class="r num strong">${rupiah(m.untung)}</td>
                            </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </section>` : ''}`;

        hasil.querySelectorAll('[data-tanggal]').forEach((tr) => tr.addEventListener('click', () => {
            location.hash = `#/catat?tanggal=${tr.dataset.tanggal}`;
        }));
    }

    page.querySelectorAll('[data-periode]').forEach((b) => b.addEventListener('click', () => {
        pilihan.periode = b.dataset.periode;
        muat();
    }));
    inputBulan.addEventListener('change', () => {
        if (!inputBulan.value) return;
        pilihan.bulan = inputBulan.value;
        muat();
    });
    inputTahun.addEventListener('change', () => {
        pilihan.tahun = inputTahun.value;
        muat();
    });
    page.querySelector('[data-excel]').addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        setLoading(btn, true, 'Menyiapkan...');
        try {
            const nama = await downloadFile(`/api/rekap/excel${query({ periode: pilihan.periode, kodeCabang: cabang?.kodeCabang, ...rentang() })}`);
            toast(nama, 'success', { title: 'Excel diunduh' });
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setLoading(btn, false);
        }
    });

    muat();
}
