import { api } from '../api.js';
import { icons, lampIllustration } from '../icons.js';
import { esc } from '../format.js';
import { setLoading } from '../ui.js';
import { gambar } from '../gambar.js';

export function renderLogin(root, { onSuccess, message }) {
    root.innerHTML = `
        <div class="login">
            <section class="login-art">
                <div class="brand">
                    <span class="brand-mark">${icons.lampu}</span>
                    <span class="brand-text"><strong>Angkringan Pak Kece</strong><span>Catatan jualan harian</span></span>
                </div>
                <div class="login-art-illustration">${lampIllustration}</div>
                <div class="login-foods">${['nasi', 'sate', 'gorengan', 'bacem', 'sosis'].map((k) => `<span>${gambar(k)}</span>`).join('')}</div>
            </section>
            <section class="login-panel">
                <form class="login-card" novalidate>
                    <h1>Masuk</h1>
                    <div class="alert alert-error ${message ? '' : 'hidden'}" data-form-error>${message ? `${icons.peringatan}<span>${esc(message)}</span>` : ''}</div>
                    <div class="field">
                        <label for="login-username">Username</label>
                        <input class="input" id="login-username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required>
                    </div>
                    <div class="field">
                        <label for="login-password">Password</label>
                        <div class="password-wrap">
                            <input class="input" id="login-password" name="password" type="password" autocomplete="current-password" required>
                            <button type="button" class="password-toggle" data-toggle aria-label="Tampilkan password">Lihat</button>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary" data-submit>Masuk</button>
                </form>
            </section>
        </div>`;

    const form = root.querySelector('form');
    const banner = form.querySelector('[data-form-error]');
    const password = form.querySelector('[name=password]');
    const toggle = form.querySelector('[data-toggle]');

    toggle.addEventListener('click', () => {
        const show = password.type === 'password';
        password.type = show ? 'text' : 'password';
        toggle.textContent = show ? 'Sembunyi' : 'Lihat';
        toggle.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = form.username.value.trim();
        if (!username || !password.value) {
            showError('Username dan password wajib diisi.');
            return;
        }
        const btn = form.querySelector('[data-submit]');
        setLoading(btn, true, 'Memeriksa...');
        try {
            const admin = await api.post('/api/auth/login', { username, password: password.value }, { skipAuthRedirect: true });
            onSuccess(admin);
        } catch (err) {
            setLoading(btn, false);
            password.value = '';
            password.focus();
            showError(err.message);
        }
    });

    function showError(msg) {
        banner.innerHTML = `${icons.peringatan}<span>${esc(msg)}</span>`;
        banner.classList.remove('hidden');
    }

    form.username.focus();
}
