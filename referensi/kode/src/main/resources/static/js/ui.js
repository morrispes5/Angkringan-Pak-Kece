// Komponen UI bersama: toast, modal, konfirmasi, error form, empty state, dan grafik batang.
import { icons } from './icons.js';
import { esc, rupiahRingkas } from './format.js';

const TOAST = {
    success: { icon: 'cek', title: 'Berhasil' },
    error: { icon: 'peringatan', title: 'Gagal' },
    warning: { icon: 'peringatan', title: 'Perhatian' },
    info: { icon: 'info', title: 'Info' }
};

/** Notifikasi pojok kanan bawah: success | error | warning | info, dengan garis waktu yang menyusut. */
export function toast(message, type = 'success', { title, duration = 4200 } = {}) {
    const box = document.getElementById('toasts');
    const cfg = TOAST[type] || TOAST.success;
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.style.setProperty('--toast-ms', `${duration}ms`);
    el.innerHTML = `
        <span class="toast-icon">${icons[cfg.icon]}</span>
        <div class="toast-text"><strong>${esc(title || cfg.title)}</strong><span>${esc(message)}</span></div>
        <button type="button" class="toast-close" aria-label="Tutup notifikasi">×</button>
        <span class="toast-bar"></span>`;
    box.appendChild(el);
    const tutup = () => {
        el.classList.add('leaving');
        setTimeout(() => el.remove(), 220);
    };
    el.querySelector('.toast-close').addEventListener('click', tutup);
    setTimeout(tutup, duration);
}

/**
 * Membuka modal. `body` berisi HTML form; `onSubmit(form)` dipanggil saat disimpan
 * dan boleh melempar error (ditampilkan di modal). Mengembalikan fungsi close.
 */
export function openModal({ title, description = '', body, submitLabel = 'Simpan', danger = false, onSubmit, onOpen }) {
    const root = document.getElementById('modal-root');
    const previousFocus = document.activeElement;
    root.innerHTML = `
        <div class="modal-backdrop">
            <form class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" novalidate>
                <div class="modal-head">
                    <h2 id="modal-title">${esc(title)}</h2>
                    ${description ? `<p>${esc(description)}</p>` : ''}
                </div>
                <div class="modal-body">
                    <div class="alert alert-error hidden" data-form-error></div>
                    ${body}
                </div>
                <div class="modal-foot">
                    <button type="button" class="btn btn-ghost" data-cancel>Batal</button>
                    <button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-submit>${esc(submitLabel)}</button>
                </div>
            </form>
        </div>`;
    const backdrop = root.firstElementChild;
    const form = backdrop.querySelector('form');

    const close = () => {
        document.removeEventListener('keydown', onKey);
        root.innerHTML = '';
        previousFocus?.focus?.();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
    form.querySelector('[data-cancel]').addEventListener('click', close);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(form);
        const btn = form.querySelector('[data-submit]');
        setLoading(btn, true);
        try {
            await onSubmit(form);
            close();
        } catch (err) {
            showErrors(form, err);
            setLoading(btn, false);
        }
    });

    onOpen?.(form);
    const first = form.querySelector('input:not([type=hidden]):not([readonly]), select, textarea');
    (first || form.querySelector('[data-submit]')).focus();
    return close;
}

export function confirmDialog({ title, message, confirmLabel = 'Ya, lanjutkan', danger = true }) {
    return new Promise((resolve) => {
        let confirmed = false;
        const close = openModal({
            title,
            body: `<p style="color:var(--text-2);margin-bottom:12px">${esc(message)}</p>`,
            submitLabel: confirmLabel,
            danger,
            onSubmit: async () => { confirmed = true; }
        });
        const observer = new MutationObserver(() => {
            if (!document.querySelector('#modal-root .modal')) {
                observer.disconnect();
                resolve(confirmed);
            }
        });
        observer.observe(document.getElementById('modal-root'), { childList: true });
        return close;
    });
}

export function setLoading(button, loading, text = 'Menyimpan...') {
    if (!button) return;
    if (loading) {
        button.dataset.label = button.innerHTML;
        button.textContent = text;
        button.disabled = true;
    } else {
        if (button.dataset.label) button.innerHTML = button.dataset.label;
        button.disabled = false;
    }
}

export function clearErrors(form) {
    form.querySelectorAll('[data-error-for]').forEach((el) => { el.textContent = ''; });
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    const banner = form.querySelector('[data-form-error]');
    if (banner) {
        banner.classList.add('hidden');
        banner.textContent = '';
    }
}

/** Tampilkan error dari API: per-field bila ada, selain itu sebagai banner di atas form. */
export function showErrors(form, err) {
    let matched = false;
    if (err?.fieldErrors) {
        Object.entries(err.fieldErrors).forEach(([field, msg]) => {
            const slot = form.querySelector(`[data-error-for="${field}"]`);
            const input = form.querySelector(`[name="${field}"]`);
            if (slot) {
                slot.textContent = msg;
                matched = true;
            }
            input?.classList.add('is-invalid');
        });
    }
    const banner = form.querySelector('[data-form-error]');
    if (!matched) {
        if (banner) {
            banner.innerHTML = `${icons.peringatan}<span>${esc(err?.message || 'Periksa kembali isian.')}</span>`;
            banner.classList.remove('hidden');
            banner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
            toast(err?.message || 'Terjadi kesalahan.', 'error');
        }
    }
}

export function field({ name, label, type = 'text', value = '', hint = '', attrs = '', prefix = '' }) {
    const input = `<input class="input" id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}>`;
    return `
        <div class="field">
            <label for="f-${name}">${esc(label)}</label>
            ${prefix ? `<div class="input-prefix"><span>${esc(prefix)}</span>${input}</div>` : input}
            ${hint ? `<span class="hint">${hint}</span>` : ''}
            <span class="field-error" data-error-for="${name}"></span>
        </div>`;
}

export function loading(text = 'Memuat data...') {
    return `<div class="loading-block" aria-label="${esc(text)}">
        <div class="skeleton-grid">${'<div class="skeleton sk-card"></div>'.repeat(4)}</div>
        <div class="skeleton sk-wide"></div>
        <span class="loading-text"><span class="spinner"></span>${esc(text)}</span>
    </div>`;
}

export function empty({ title, text = '', action = '', icon = icons.kosong }) {
    return `
        <div class="empty">
            <div class="empty-icon">${icon}</div>
            <h3>${esc(title)}</h3>
            ${text ? `<p>${esc(text)}</p>` : ''}
            ${action}
        </div>`;
}

export function errorBox(message) {
    return `<div class="alert alert-error">${icons.peringatan}<div><strong>Gagal memuat data.</strong> ${esc(message)}</div></div>`;
}

/**
 * Grafik batang SVG sederhana (tanpa library). Nilai negatif (rugi) digambar merah di bawah garis nol.
 * data: [{ label, sublabel, value, highlight }]
 */
export function barChart(data, { height = 220, width = 720, valueFormatter = rupiahRingkas, showValues = true } = {}) {
    if (!data.length) return '<div class="chart-empty">Belum ada data.</div>';
    const padTop = 26;
    const padBottom = data.some((d) => d.sublabel) ? 44 : 28;
    const padX = 8;
    const max = Math.max(...data.map((d) => d.value), 0);
    const min = Math.min(...data.map((d) => d.value), 0);
    const niceMax = max * 1.12;
    const niceMin = min * 1.18;
    const span = niceMax - niceMin || 1;
    const innerH = height - padTop - padBottom - (min < 0 ? 14 : 0);
    const zeroY = padTop + innerH * (niceMax / span);
    const slot = (width - padX * 2) / data.length;
    const barW = Math.max(4, Math.min(56, slot * 0.62));
    const showLabelEvery = Math.max(1, Math.ceil(54 / slot));
    const valuesVisible = showValues && slot >= 34;
    const axisY = padTop + innerH + (min < 0 ? 14 : 0);

    const grid = [0.25, 0.5, 0.75, 1].map((f) => {
        const y = padTop + innerH - innerH * f;
        return `<line class="grid-line" x1="${padX}" x2="${width - padX}" y1="${y}" y2="${y}"/>`;
    }).join('') + (min < 0 ? `<line class="zero-line" x1="${padX}" x2="${width - padX}" y1="${zeroY}" y2="${zeroY}"/>` : '');

    const bars = data.map((d, i) => {
        const h = d.value !== 0 ? Math.max(2, (Math.abs(d.value) / span) * innerH) : 0;
        const x = padX + slot * i + (slot - barW) / 2;
        const neg = d.value < 0;
        const y = neg ? zeroY : zeroY - h;
        const cls = d.value === 0 ? 'bar dim' : neg ? 'bar neg' : d.highlight ? 'bar current' : 'bar';
        const showLabel = i % showLabelEvery === 0 || i === data.length - 1;
        const valueY = neg ? y + h + 13 : y - 7;
        return `
            <g class="bar-group">
                <title>${esc(d.title || d.label)}: ${esc(d.tooltip || valueFormatter(d.value))}</title>
                <rect class="${cls}" x="${x}" y="${d.value !== 0 ? y : zeroY - 2}" width="${barW}" height="${d.value !== 0 ? h : 2}" rx="${Math.min(6, barW / 3)}"/>
                ${valuesVisible && d.value !== 0 ? `<text class="value-label" x="${x + barW / 2}" y="${valueY}" text-anchor="middle" ${neg ? 'style="fill:var(--danger)"' : ''}>${esc(valueFormatter(d.value))}</text>` : ''}
                ${showLabel ? `<text class="axis-label" x="${x + barW / 2}" y="${axisY + 17}" text-anchor="middle" ${d.highlight ? 'style="font-weight:700;fill:var(--text)"' : ''}>${esc(d.label)}</text>` : ''}
                ${showLabel && d.sublabel ? `<text class="axis-label" x="${x + barW / 2}" y="${axisY + 32}" text-anchor="middle">${esc(d.sublabel)}</text>` : ''}
            </g>`;
    }).join('');

    return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Grafik batang">${grid}${bars}</svg>`;
}

/** Menggambar grafik selebar elemen tujuan, sehingga ukuran teks tetap normal di layar kecil maupun lebar. */
export function mountChart(el, data, opts = {}) {
    if (!el) return;
    const draw = () => {
        el.innerHTML = barChart(data, { ...opts, width: Math.max(300, Math.round(el.clientWidth)) });
    };
    draw();
    let last = el.clientWidth;
    const observer = new ResizeObserver(() => {
        if (!el.isConnected) {
            observer.disconnect();
            return;
        }
        if (Math.abs(el.clientWidth - last) > 24) {
            last = el.clientWidth;
            draw();
        }
    });
    observer.observe(el);
}
