// Halaman Analisis: untung tiap bulan, menu paling laku, lalu rincian hari ke-1 s/d akhir bulan.
import { api, downloadFile, query } from '../api.js';
import { icons } from '../icons.js';
import { gambar } from '../gambar.js';
import { angka, esc, rupiah, rupiahRingkas, today } from '../format.js';
import { errorBox, loading, mountChart, setLoading, toast } from '../ui.js';

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI_PENDEK = { Senin: 'Sen', Selasa: 'Sel', Rabu: 'Rab', Kamis: 'Kam', Jumat: 'Jum', Sabtu: 'Sab', Minggu: 'Min' };

const persen = (v) => `${Number(v || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
const neg = (v) => (Number(v) < 0 ? 'neg' : '');

/** Selisih dibanding bulan lalu, misalnya "▲ Rp 120.000 (+5%) dari bulan lalu". */
function selisih(sekarang, lalu) {
    const a = Number(sekarang || 0);
    const b = Number(lalu || 0);
    if (!b) return '';
    const d = a - b;
    const p = Math.round((d / Math.abs(b)) * 100);
    const naik = d >= 0;
    return `<span class="delta ${naik ? 'up' : 'down'}">${naik ? '▲' : '▼'} ${rupiah(Math.abs(d))} (${naik ? "+" : "−"}${Math.abs(p)}%) vs bulan lalu</span>`;
}

/** Batang mendatar untuk perbandingan menu. */
function barMenu(list, { nilai = (m) => m.laku, label = (m) => `${angka(m.laku)} porsi`, sub = (m) => persen(m.persenLaku) } = {}) {
    const ada = list.filter((m) => nilai(m) > 0);
    if (!ada.length) return '<div class="empty-mini">Belum ada yang laku.</div>';
    const max = Math.max(...ada.map(nilai));
    return `<ul class="hbars">${ada.map((m, i) => `
        <li>
            <span class="hbar-name"><span class="pic-sm">${gambar(m.gambar)}</span>${esc(m.namaMenu)}</span>
            <span class="hbar-track"><span class="hbar-fill ${i === 0 ? 'top' : ''}" style="width:${Math.max(2, (nilai(m) / max) * 100)}%"></span></span>
            <span class="hbar-val"><strong>${label(m)}</strong><small>${sub(m)}</small></span>
        </li>`).join('')}</ul>`;
}

export async function renderAnalisis(page, { cabang, params }) {
    const bulanIni = today().slice(0, 7);
    const pilihan = {
        tahun: Number((params.bulan || bulanIni).slice(0, 4)),
        bulan: params.bulan || null
    };

    page.innerHTML = `
        <header class="page-head">
            <div>
                <p class="eyebrow">${esc(cabang?.namaCabang || '')}</p>
                <h1>Analisis Untung</h1>
            </div>
            <select class="select input-auto" data-tahun aria-label="Pilih tahun"></select>
        </header>
        <div class="stack" data-tahunan>${loading()}</div>
        <div class="stack" data-bulanan></div>`;

    const elTahun = page.querySelector('[data-tahunan]');
    const elBulan = page.querySelector('[data-bulanan]');
    const pilihTahun = page.querySelector('[data-tahun]');
    let dataTahun = null;

    async function muatTahun() {
        elTahun.innerHTML = loading();
        try {
            dataTahun = await api.get(`/api/analisis${query({ tahun: pilihan.tahun })}`);
        } catch (err) {
            elTahun.innerHTML = errorBox(err.message);
            return;
        }
        pilihTahun.innerHTML = dataTahun.tahunTersedia
            .map((t) => `<option value="${t}" ${t === dataTahun.tahun ? 'selected' : ''}>${t}</option>`).join('');

        // Bulan yang ditampilkan: yang ada jualannya, ditambah bulan berjalan.
        const tampil = dataTahun.bulan.filter((b) => b.hariJualan > 0 || b.bulan === bulanIni);
        if (!pilihan.bulan || !tampil.some((b) => b.bulan === pilihan.bulan)) {
            const sekarang = tampil.find((b) => b.bulan === bulanIni && b.hariJualan > 0);
            const terakhir = [...tampil].reverse().find((b) => b.hariJualan > 0);
            pilihan.bulan = (sekarang || terakhir || tampil[tampil.length - 1])?.bulan || null;
        }
        gambarTahun(tampil);
        if (pilihan.bulan) muatBulan();
        else elBulan.innerHTML = '';
    }

    function gambarTahun(tampil) {
        const t = dataTahun.total;
        if (!tampil.length) {
            elTahun.innerHTML = `<section class="card"><div class="empty-mini">Belum ada catatan jualan di tahun ${dataTahun.tahun}.</div></section>`;
            return;
        }
        const terlaris = dataTahun.perMenu.find((m) => m.laku > 0);
        elTahun.innerHTML = `
            <section class="stat-row stat-row-4">
                <div class="stat stat-main"><span class="stat-label">Untung bersih ${dataTahun.tahun}</span><strong class="stat-value ${neg(t.untungBersih)}">${rupiah(t.untungBersih)}</strong><span class="stat-sub">dari ${angka(t.hariDicatat)} hari jualan</span></div>
                <div class="stat"><span class="stat-label">Rata-rata per bulan</span><strong class="stat-value">${rupiah(Math.round(t.untungBersih / Math.max(1, tampil.filter((b) => b.hariJualan > 0).length)))}</strong><span class="stat-sub">${tampil.filter((b) => b.hariJualan > 0).length} bulan jualan</span></div>
                <div class="stat"><span class="stat-label">Hari libur</span><strong class="stat-value">${angka(dataTahun.hariLibur)} hari</strong><span class="stat-sub">tidak jualan</span></div>
                <div class="stat"><span class="stat-label">Paling laku</span><strong class="stat-value">${esc(terlaris?.namaMenu || '-')}</strong><span class="stat-sub">${terlaris ? `${angka(terlaris.laku)} porsi · ${persen(terlaris.persenLaku)}` : ''}</span></div>
            </section>

            <section class="card">
                <div class="card-head"><h2>Untung per bulan</h2><span class="muted small">Klik bulan untuk lihat per hari</span></div>
                <div class="chart-box" data-chart-tahun></div>
                <div class="bulan-grid">
                    ${tampil.map((b) => {
                        const i = Number(b.bulan.slice(5)) - 1;
                        return `
                        <button type="button" class="bulan-card ${b.bulan === pilihan.bulan ? 'active' : ''}" data-bulan="${b.bulan}">
                            <span class="bulan-nama">${esc(b.label)}</span>
                            <strong class="${neg(b.ringkasan.untungBersih)}">${b.hariJualan ? rupiah(b.ringkasan.untungBersih) : 'Belum ada'}</strong>
                            <span class="bulan-sub">${b.hariJualan} hari jualan${b.hariLibur ? ` · <em>${b.hariLibur} libur</em>` : ''}</span>
                            ${b.menuTerlaris ? `<span class="bulan-sub">Terlaris: ${esc(b.menuTerlaris)}</span>` : ''}
                            <span class="sr-only">${BULAN_PENDEK[i]}</span>
                        </button>`;
                    }).join('')}
                </div>
            </section>

            <section class="card">
                <div class="card-head"><h2>Menu paling laku ${dataTahun.tahun}</h2><span class="muted small">jumlah porsi laku · porsi dari semua</span></div>
                ${barMenu(dataTahun.perMenu)}
            </section>`;

        mountChart(elTahun.querySelector('[data-chart-tahun]'), tampil.map((b) => ({
            label: BULAN_PENDEK[Number(b.bulan.slice(5)) - 1],
            title: b.label,
            value: Number(b.ringkasan.untungBersih),
            highlight: b.bulan === pilihan.bulan
        })), { height: 220 });

        elTahun.querySelectorAll('[data-bulan]').forEach((el) => el.addEventListener('click', () => {
            pilihan.bulan = el.dataset.bulan;
            elTahun.querySelectorAll('[data-bulan]').forEach((x) => x.classList.toggle('active', x === el));
            history.replaceState(null, '', `#/analisis?bulan=${pilihan.bulan}`);
            muatBulan(true);
        }));
    }

    async function muatBulan(gulir = false) {
        elBulan.innerHTML = loading();
        let d;
        try {
            d = await api.get(`/api/analisis/bulan${query({ bulan: pilihan.bulan })}`);
        } catch (err) {
            elBulan.innerHTML = errorBox(err.message);
            return;
        }
        gambarBulan(d);
        if (gulir) elBulan.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function gambarBulan(d) {
        if (!d.hariJualan) {
            elBulan.innerHTML = `
                <header class="section-head"><div><p class="eyebrow">Rincian per hari</p><h2>${esc(d.label)}</h2></div></header>
                <section class="card">
                    <div class="empty-mini">
                        Belum ada catatan jualan di ${esc(d.label)}.<br>
                        <a class="btn btn-primary mt" href="#/catat">${icons.catat}Catat jualan</a>
                    </div>
                </section>`;
            return;
        }
        const t = d.total;
        const best = d.hariTerbaik;
        const low = d.hariTerendah;
        const pakaiMenu = d.menu.map((m, i) => ({ ...m, i }))
            .filter((m) => d.hari.some((h) => h.laku[m.i] > 0));
        const polaMax = Math.max(1, ...d.polaHari.map((p) => Number(p.rataRataUntung)));
        const lainList = (d.rincianPengeluaran || []).filter((p) => p.kategori !== 'UPAH');
        const lainPerTanggal = {};
        lainList.forEach((p) => { (lainPerTanggal[p.tanggal] ||= []).push(p.keterangan || 'Pengeluaran lain'); });
        const tglPendek = (iso) => { const [, m, dd] = iso.split('-'); return `${Number(dd)} ${BULAN_PENDEK[Number(m) - 1]}`; };

        elBulan.innerHTML = `
            <header class="section-head">
                <div>
                    <p class="eyebrow">Rincian per hari</p>
                    <h2>${esc(d.label)}</h2>
                </div>
                <button type="button" class="btn btn-excel" data-excel>${icons.excel}Download Excel</button>
            </header>

            <section class="stat-row stat-row-4">
                <div class="stat stat-main"><span class="stat-label">Untung bersih</span><strong class="stat-value ${neg(t.untungBersih)}">${rupiah(t.untungBersih)}</strong><span class="stat-sub">${selisih(t.untungBersih, d.bulanLalu.untungBersih) || '&nbsp;'}</span></div>
                <div class="stat"><span class="stat-label">Rata-rata sehari</span><strong class="stat-value">${rupiah(d.rataRataUntung)}</strong><span class="stat-sub">per hari jualan</span></div>
                <div class="stat"><span class="stat-label">Hari jualan</span><strong class="stat-value">${d.hariJualan} hari</strong><span class="stat-sub">${d.hariLibur ? `${d.hariLibur} hari libur` : 'tidak ada libur'}</span></div>
                <div class="stat"><span class="stat-label">Hari terbaik</span><strong class="stat-value">${best ? rupiah(best.ringkasan.untungBersih) : '-'}</strong><span class="stat-sub">${best ? `${esc(best.hari)}, ${best.tanggalKe} ${esc(d.label.split(' ')[0])}` : ''}</span></div>
            </section>

            <section class="card">
                <div class="card-head"><h2>Untung tiap hari</h2>
                    <span class="legend"><i class="lg lg-jual"></i>jualan <i class="lg lg-libur"></i>libur</span>
                </div>
                <div class="chart-box" data-chart-bulan></div>
            </section>

            <section class="card">
                <div class="card-head"><h2>Tabel harian</h2>
                    <span class="legend"><i class="lg lg-best"></i>paling untung <i class="lg lg-low"></i>paling sepi <i class="lg lg-libur"></i>libur</span>
                </div>
                <div class="table-wrap">
                    <table class="table sheet sheet-grid">
                        <thead><tr>
                            <th class="c">Tgl</th><th>Hari</th>
                            ${pakaiMenu.map((m) => `<th class="r" title="${esc(m.namaMenu)} (laku)">${esc(m.namaMenu)}</th>`).join('')}
                            <th class="r">Total laku</th><th class="r">Omzet</th><th class="r">Upah</th><th class="r" title="Beli es, areng, plastik, dll.">Pengeluaran lain</th><th class="r">Untung bersih</th>
                        </tr></thead>
                        <tbody>${d.hari.map((h) => {
                            const r = h.ringkasan;
                            if (h.status !== 'JUALAN') {
                                const libur = h.status === 'LIBUR';
                                return `<tr class="${libur ? 'row-libur' : 'row-nanti'}">
                                    <td class="c num">${h.tanggalKe}</td><td>${esc(h.hari)}</td>
                                    <td colspan="${pakaiMenu.length + 5}" class="ket">${libur ? 'Libur, tidak jualan' : (h.tanggal === today() ? 'Hari ini, belum dicatat' : 'Belum dicatat')}</td>
                                </tr>`;
                            }
                            const tanda = best && h.tanggal === best.tanggal ? 'row-best' : low && h.tanggal === low.tanggal ? 'row-low' : '';
                            return `<tr class="row-link ${tanda}" data-tanggal="${h.tanggal}">
                                <td class="c num">${h.tanggalKe}</td><td>${esc(h.hari)}</td>
                                ${pakaiMenu.map((m) => `<td class="r num">${h.laku[m.i] ? angka(h.laku[m.i]) : '<span class="muted">0</span>'}</td>`).join('')}
                                <td class="r num strong">${angka(r.laku)}</td>
                                <td class="r num">${rupiah(r.omzet)}</td>
                                <td class="r num">${rupiah(r.upah)}</td>
                                <td class="r num" title="${esc((lainPerTanggal[h.tanggal] || []).join(', '))}">${Number(r.pengeluaranLain) ? `${rupiah(r.pengeluaranLain)}<small class="cell-note">${esc((lainPerTanggal[h.tanggal] || []).join(', '))}</small>` : '<span class="muted">-</span>'}</td>
                                <td class="r num strong ${neg(r.untungBersih)}">${rupiah(r.untungBersih)}</td>
                            </tr>`;
                        }).join('')}</tbody>
                        <tfoot><tr>
                            <td></td><td>TOTAL</td>
                            ${pakaiMenu.map((m) => `<td class="r num">${angka(d.hari.reduce((s, h) => s + (h.laku[m.i] || 0), 0))}</td>`).join('')}
                            <td class="r num">${angka(t.laku)}</td>
                            <td class="r num">${rupiah(t.omzet)}</td>
                            <td class="r num">${rupiah(t.upah)}</td>
                            <td class="r num">${rupiah(t.pengeluaranLain)}</td>
                            <td class="r num ${neg(t.untungBersih)}">${rupiah(t.untungBersih)}</td>
                        </tr></tfoot>
                    </table>
                </div>
            </section>

            <section class="card">
                <div class="card-head"><h2>Ke mana uang keluar?</h2><span class="muted small">selain setor ke pusat</span></div>
                <div class="keluar-ringkas">
                    <div><span class="muted small">Upah harian</span><strong>${rupiah(t.upah)}</strong><small class="muted">${d.hariJualan} hari jualan, libur tidak dibayar</small></div>
                    <div><span class="muted small">Pengeluaran lain</span><strong>${rupiah(t.pengeluaranLain)}</strong><small class="muted">${lainList.length} kali</small></div>
                    <div><span class="muted small">Total pengeluaran</span><strong>${rupiah(t.pengeluaran)}</strong><small class="muted">mengurangi untung barang ${rupiah(t.untungBarang)}</small></div>
                </div>
                ${lainList.length ? `
                <div class="table-wrap mt">
                    <table class="table sheet">
                        <thead><tr><th>Tanggal</th><th>Untuk apa</th><th class="r">Nominal</th></tr></thead>
                        <tbody>${lainList.map((p) => `
                            <tr class="row-link" data-tanggal="${p.tanggal}"><td class="nowrap">${tglPendek(p.tanggal)}</td><td>${esc(p.keterangan || 'Pengeluaran lain')}</td><td class="r num">${rupiah(p.nominal)}</td></tr>`).join('')}
                        </tbody>
                        <tfoot><tr><td></td><td>TOTAL</td><td class="r num">${rupiah(t.pengeluaranLain)}</td></tr></tfoot>
                    </table>
                </div>` : '<div class="empty-mini">Bulan ini tidak ada pengeluaran lain selain upah.</div>'}
            </section>

            <div class="grid grid-2">
                <section class="card">
                    <div class="card-head"><h2>Menu bulan ini</h2></div>
                    ${barMenu(d.perMenu, { sub: (m) => `${persen(m.persenLaku)} · ±${angka(m.rataRataLaku)}/hari` })}
                    ${d.perMenu.some((m) => m.bawa > 0) ? `
                    <div class="table-wrap mt">
                        <table class="table sheet">
                            <thead><tr><th>Menu</th><th class="r">Bawa</th><th class="r">Laku</th><th class="r">Terjual</th><th class="r">Untung</th></tr></thead>
                            <tbody>${d.perMenu.filter((m) => m.bawa > 0).map((m) => `
                                <tr><td>${esc(m.namaMenu)}</td><td class="r num">${angka(m.bawa)}</td><td class="r num">${angka(m.laku)}</td>
                                <td class="r num">${persen(m.persenTerjual)}</td><td class="r num strong">${rupiah(m.untung)}</td></tr>`).join('')}
                            </tbody>
                        </table>
                    </div>` : ''}
                </section>
                <section class="card">
                    <div class="card-head"><h2>Hari paling ramai</h2><span class="muted small">rata-rata untung</span></div>
                    <ul class="hbars">${d.polaHari.map((p) => `
                        <li>
                            <span class="hbar-name">${esc(p.hari)}</span>
                            <span class="hbar-track"><span class="hbar-fill ${Number(p.rataRataUntung) === polaMax && p.jumlahHari ? 'top' : ''}" style="width:${p.jumlahHari ? Math.max(2, (Number(p.rataRataUntung) / polaMax) * 100) : 0}%"></span></span>
                            <span class="hbar-val"><strong>${p.jumlahHari ? rupiahRingkas(p.rataRataUntung) : '-'}</strong><small>${p.jumlahHari}× jualan</small></span>
                        </li>`).join('')}
                    </ul>
                    ${low ? `<p class="muted small mt">Paling sepi: ${esc(low.hari)} ${low.tanggalKe} ${esc(d.label.split(' ')[0])}, untung ${rupiah(low.ringkasan.untungBersih)}.</p>` : ''}
                </section>
            </div>`;

        mountChart(elBulan.querySelector('[data-chart-bulan]'), d.hari.map((h) => ({
            label: String(h.tanggalKe),
            sublabel: HARI_PENDEK[h.hari],
            title: `${h.hari}, ${h.tanggalKe}`,
            tooltip: h.status === 'JUALAN' ? rupiah(h.ringkasan.untungBersih) : h.status === 'LIBUR' ? 'Libur' : 'Belum dicatat',
            value: h.status === 'JUALAN' ? Number(h.ringkasan.untungBersih) : 0,
            highlight: best && h.tanggal === best.tanggal
        })), { height: 230, showValues: false });

        elBulan.querySelectorAll('[data-tanggal]').forEach((tr) => tr.addEventListener('click', () => {
            location.hash = `#/catat?tanggal=${tr.dataset.tanggal}`;
        }));
        elBulan.querySelector('[data-excel]').addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            setLoading(btn, true, 'Menyiapkan...');
            try {
                const nama = await downloadFile(`/api/analisis/excel${query({ bulan: d.bulan, kodeCabang: cabang?.kodeCabang })}`);
                toast(nama, 'success', { title: 'Excel diunduh' });
            } catch (err) {
                toast(err.message, 'error');
            } finally {
                setLoading(btn, false);
            }
        });
    }

    pilihTahun.addEventListener('change', () => {
        pilihan.tahun = Number(pilihTahun.value);
        pilihan.bulan = null;
        muatTahun();
    });

    muatTahun();
}
