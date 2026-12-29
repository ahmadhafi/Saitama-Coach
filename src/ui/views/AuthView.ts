import { getLang } from '../../i18n/translations';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';

export interface AuthViewCallbacks {
  onAuthenticated: () => Promise<void>;
  onContinueOffline: () => void;
}

export function renderAuthView(
  container: HTMLElement,
  ctx: AppContext,
  callbacks: AuthViewCallbacks,
): void {
  let status = ctx.syncClient.getStatus();
  let mode: 'login' | 'register' = !status.available || status.hasUsers ? 'login' : 'register';
  let errorMsg = '';
  let infoMsg = '';
  let busy = false;
  let showPassword = false;

  // Preserve typed form inputs across error / retry / mode re-renders
  let savedDisplayName = '';
  let savedUsername = '';
  let savedPassword = '';

  const captureInputs = () => {
    const dn = container.querySelector<HTMLInputElement>('#auth-display-name');
    const un = container.querySelector<HTMLInputElement>('#auth-username');
    const pw = container.querySelector<HTMLInputElement>('#auth-password');
    if (dn) savedDisplayName = dn.value;
    if (un) savedUsername = un.value;
    if (pw) savedPassword = pw.value;
  };

  const paint = () => {
    status = ctx.syncClient.getStatus();
    const isId = getLang() === 'id';

    const serverOfflineBanner = !status.available
      ? `<div class="panel-fault small row-between">
          <span>${isId ? 'Server sedang offline.' : 'Server offline.'}</span>
          <button id="auth-retry-btn" type="button" class="btn btn-sm btn-pill" ${busy ? 'disabled' : ''}>${isId ? 'Coba Lagi' : 'Retry'}</button>
        </div>`
      : '';

    container.innerHTML = `
      <div class="auth-shell">
        <div class="hw-hero tone-cobalt" style="min-height:142px">
          <img class="hw-card-bg" src="./images/hero-saitama.jpg" alt="Saitama Coach" style="object-position:center 20%" />
          <div class="hw-card-scrim"></div>
          <div class="hw-card-content">
            <div class="hw-hero-kicker">${isId ? 'LATIHAN RUMAHAN AI' : 'HOME WORKOUT AI'}</div>
            <div>
              <h1 style="margin:0;color:#fff">Saitama Coach</h1>
              <p class="hw-card-sub">${isId ? 'Akun terpisah. Progres bareng pasangan.' : 'Separate accounts. Shared progress.'}</p>
            </div>
          </div>
        </div>

        <div class="panel stack-sm">
          ${serverOfflineBanner}
          <div class="auth-mode-tabs">
            <button id="auth-tab-login" type="button" class="pill-tab ${mode === 'login' ? 'is-active' : ''}" style="flex:1">${isId ? 'Masuk' : 'Sign In'}</button>
            <button id="auth-tab-register" type="button" class="pill-tab ${mode === 'register' ? 'is-active' : ''}" style="flex:1">${isId ? 'Buat Akun' : 'Create Account'}</button>
          </div>

          <form id="auth-form" class="stack-sm">
            ${
              mode === 'register'
                ? `<div class="field">
                    <label for="auth-display-name">${isId ? 'Nama Tampilan' : 'Display Name'}</label>
                    <input id="auth-display-name" class="input" type="text" maxlength="32" placeholder="${isId ? 'Nama kamu' : 'Your name'}" autocomplete="name" value="${escapeHtml(savedDisplayName)}" required />
                  </div>`
                : ''
            }
            <div class="field">
              <label for="auth-username">Username</label>
              <input id="auth-username" class="input" type="text" maxlength="24" placeholder="${isId ? 'contoh: nama_kamu' : 'e.g. username'}" autocomplete="username" autocapitalize="none" value="${escapeHtml(savedUsername)}" required />
            </div>
            <div class="field">
              <label for="auth-password">${isId ? 'Kata Sandi' : 'Password'}</label>
              <div class="pw-input-wrap">
                <input id="auth-password" class="input" type="${showPassword ? 'text' : 'password'}" minlength="6" maxlength="72" placeholder="${isId ? 'Minimal 6 karakter' : 'Min 6 characters'}" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}" value="${escapeHtml(savedPassword)}" required />
                <button id="auth-toggle-pw" type="button" class="pw-toggle-btn" aria-label="${showPassword ? (isId ? 'Sembunyikan sandi' : 'Hide password') : (isId ? 'Tampilkan sandi' : 'Show password')}">
                  ${showPassword ? (isId ? 'Tutup' : 'Hide') : (isId ? 'Lihat' : 'Show')}
                </button>
              </div>
            </div>

            ${infoMsg ? `<div class="panel small">${escapeHtml(infoMsg)}</div>` : ''}
            ${errorMsg ? `<div class="panel-fault small">${escapeHtml(errorMsg)}</div>` : ''}

            <button id="auth-submit-btn" type="submit" class="btn btn-primary btn-full" ${busy ? 'disabled' : ''}>
              ${busy ? (isId ? 'Memproses...' : 'Please wait...') : mode === 'register' ? (isId ? 'Buat Akun' : 'Create Account') : (isId ? 'Masuk' : 'Sign In')}
            </button>
          </form>

          <p class="small muted" style="text-align:center;margin:2px 0 0">
            ${
              mode === 'register'
                ? isId
                  ? 'Akun pertama otomatis menjadi admin.'
                  : 'First account is admin.'
                : isId
                  ? 'Lupa kata sandi? Hubungi admin untuk reset.'
                  : 'Forgot password? Ask admin to reset.'
            }
          </p>

          <button id="auth-skip-btn" type="button" class="btn btn-sm btn-pill" style="align-self:center;margin-top:2px">
            ${isId ? 'Lanjut Offline' : 'Continue Offline'}
          </button>
        </div>
      </div>
    `;

    container.querySelector('#auth-toggle-pw')?.addEventListener('click', () => {
      captureInputs();
      showPassword = !showPassword;
      paint();
    });

    container.querySelector('#auth-retry-btn')?.addEventListener('click', async () => {
      if (busy) return;
      captureInputs();
      busy = true;
      errorMsg = '';
      infoMsg = isId ? 'Memeriksa server...' : 'Checking...';
      paint();
      const next = await ctx.syncClient.checkHealth();
      busy = false;
      if (next.available) {
        infoMsg = isId ? 'Terhubung ke server.' : 'Connected.';
        mode = next.hasUsers ? 'login' : 'register';
      } else {
        infoMsg = '';
        errorMsg = isId ? 'Server belum dapat dijangkau.' : 'Server unreachable.';
      }
      paint();
    });
    container.querySelector('#auth-tab-login')?.addEventListener('click', () => {
      captureInputs();
      mode = 'login';
      errorMsg = '';
      infoMsg = '';
      paint();
    });
    container.querySelector('#auth-tab-register')?.addEventListener('click', () => {
      captureInputs();
      mode = 'register';
      errorMsg = '';
      paint();
    });
    container.querySelector('#auth-skip-btn')?.addEventListener('click', () => {
      callbacks.onContinueOffline();
    });

    container.querySelector<HTMLFormElement>('#auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      captureInputs();
      const username = savedUsername.trim();
      const password = savedPassword;
      const displayName = savedDisplayName.trim();

      busy = true;
      errorMsg = '';
      paint();

      const res =
        mode === 'register'
          ? await ctx.syncClient.register(username, displayName, password, ctx.store)
          : await ctx.syncClient.login(username, password, ctx.store);

      busy = false;
      if (res.ok && 'pending' in res && res.pending) {
        mode = 'login';
        savedPassword = '';
        infoMsg = isId
          ? 'Akun dibuat! Minta admin menyetujui akunmu di Pengaturan, lalu masuk.'
          : 'Account created. Ask the admin to approve it, then sign in.';
        paint();
        return;
      }
      if (!res.ok) {
        errorMsg = res.error ?? (isId ? 'Gagal masuk. Periksa username & sandi.' : 'Authentication failed.');
        paint();
        return;
      }

      await callbacks.onAuthenticated();
    });
  };

  paint();
}
