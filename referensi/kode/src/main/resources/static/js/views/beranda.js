import { api } from '../api.js';
import { icons, lampIllustration } from '../icons.js';
import { angka, esc, rupiah, salam, tanggalHari } from '../format.js';
import { errorBox, loading, mountChart } from '../ui.js';

export async function renderBeranda(page, { admin }) {
    page.innerHTML = loading();
    let d;
    try {
        d = await api.get('/api/beranda');
    } catch (err) {
        page.innerHTML = errorBox(err.message);
        return;
    }
    const h = d.hariIni;
    const nama = admin.namaLengkap.replace(/\s*\(.*?\)/g, '').trim();
    const untungKelas = (v) => (Number(v) < 0 ? 'neg' : '');

    page.innerHTML = `
        <header class="page-head">
            <div>
                <p class="eyebrow">${esc(tanggalHari(d.tanggal))} · ${esc(d.cabang.namaCabang)}</p>
                <h1>${esc(salam())}, ${esc(nama)}</h1>
            </div>
        </header>

        ${d.hariIniDicatat ? `
        <section class="hero">
            <div class="hero-art">${lampIllustration}</div>
            <div class="hero-body">
                <span class="hero-label">Untung bersih hari ini</span>
                <strong class="hero-value ${untungKelas(h.untungBersih)}">${rupiah(h.untungBersih)}</strong>
                <div class="chips">
                    <span class="chip">${angka(h.laku)} laku</span>
                    <span class="chip">${angka(h.sisa)} dibalikin</span>
                    <span class="chip">Setor ${rupiah(h.setor)}</span>
                </div>
            </div>
            <a class="btn btn-light" href="#/catat">${icons.edit}Ubah</a>
        </section>` : `
        <section class="hero hero-empty">
            <div class="hero-art">${lampIllustration}</div>
            <div class="hero-body">
                <span class="hero-label">Hari ini</span>
                <strong class="hero-value">Belum dicatat</strong>
            </div>
            <a class="btn btn-primary btn-lg" href="#/catat">${icons.catat}Catat sekarang</a>
        </section>`}

        <section class="stat-row">
            ${[['Minggu ini', d.mingguIni], ['Bulan ini', d.bulanIni], ['Tahun ini', d.tahunIni]].map(([label, r]) => `
                <a class="stat" href="#/analisis">
                    <span class="stat-label">${label}</span>
                    <strong class="stat-value ${untungKelas(r.untungBersih)}">${rupiah(r.untungBersih)}</strong>
                    <span class="stat-sub">${angka(r.hariDicatat)} hari · ${angka(r.laku)} laku</span>
                </a>`).join('')}
        </section>

        <section class="card">
            <div class="card-head"><h2>7 hari terakhir</h2><a class="link" href="#/analisis">Lihat analisis ${icons.kanan}</a></div>
            <div class="chart-box" data-chart></div>
        </section>`;

    mountChart(page.querySelector('[data-chart]'), d.tujuhHari.map((b, i) => ({
        label: b.label.split(',')[0],
        sublabel: b.label.split(',')[1]?.trim().split(' ').slice(0, 2).join(' '),
        value: Number(b.ringkasan.untungBersih),
        highlight: i === d.tujuhHari.length - 1,
        title: b.label
    })), { height: 200 });

}
