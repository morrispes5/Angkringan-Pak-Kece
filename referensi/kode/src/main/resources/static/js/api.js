// Pembungkus fetch: JSON otomatis, pesan error Bahasa Indonesia, dan penanganan sesi habis.

export class ApiError extends Error {
    constructor(status, message, fieldErrors = null) {
        super(message || 'Permintaan gagal diproses.');
        this.name = 'ApiError';
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

let onUnauthorized = () => {};

// Cabang yang sedang dipakai, dikirim ke server lewat header X-Cabang di setiap request.
const KUNCI_CABANG = 'pakkece.cabang';
export function getCabang() {
    return localStorage.getItem(KUNCI_CABANG) || '';
}
export function setCabang(kode) {
    if (kode) localStorage.setItem(KUNCI_CABANG, kode);
    else localStorage.removeItem(KUNCI_CABANG);
}
function headerCabang() {
    const kode = getCabang();
    return kode ? { 'X-Cabang': kode } : {};
}

/** Dipanggil app.js agar pengguna diarahkan ke halaman login saat sesi berakhir. */
export function setUnauthorizedHandler(handler) {
    onUnauthorized = handler;
}

export function query(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
            qs.set(key, String(value).trim());
        }
    });
    const str = qs.toString();
    return str ? `?${str}` : '';
}

async function request(method, url, body, { skipAuthRedirect = false } = {}) {
    const options = {
        method,
        credentials: 'same-origin',
        headers: { Accept: 'application/json', ...headerCabang() }
    };
    if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(url, options);
    } catch {
        throw new ApiError(0, 'Tidak bisa terhubung ke server. Pastikan aplikasi sedang berjalan.');
    }

    if (response.status === 204) return null;

    let payload = null;
    if ((response.headers.get('content-type') || '').includes('application/json')) {
        payload = await response.json().catch(() => null);
    }

    if (!response.ok) {
        if (response.status === 401 && !skipAuthRedirect) {
            onUnauthorized(payload?.pesan);
        }
        throw new ApiError(response.status, payload?.pesan || `Terjadi kesalahan (HTTP ${response.status}).`,
            payload?.kesalahan || null);
    }
    return payload;
}

export const api = {
    get: (url, opts) => request('GET', url, undefined, opts),
    post: (url, body, opts) => request('POST', url, body, opts),
    put: (url, body) => request('PUT', url, body),
    del: (url) => request('DELETE', url)
};

/** Mengunduh file (Excel) dari server lalu memicu "Save as" di browser. */
export async function downloadFile(url) {
    let response;
    try {
        response = await fetch(url, { credentials: 'same-origin', headers: headerCabang() });
    } catch {
        throw new ApiError(0, 'Gagal mengunduh file. Periksa koneksi ke server.');
    }
    if (!response.ok) {
        const err = await response.json().catch(() => null);
        if (response.status === 401) onUnauthorized(err?.pesan);
        throw new ApiError(response.status, err?.pesan || `Gagal mengunduh (HTTP ${response.status}).`);
    }
    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition') || '';
    const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1] || 'rekap.xlsx';
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    return filename;
}
