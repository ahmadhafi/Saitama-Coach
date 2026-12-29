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
  let mode: 'login' | 'register' | 'forgot' = !status.available || status.hasUsers ? 'login' : 'register';
  let forgotStep: 'request' | 'confirm' = 'request';
  let errorMsg = '';
  let infoMsg = '';
  let busy = false;
  let showPassword = false;

  // Preserve typed form inputs across error / retry / mode re-renders
  let savedDisplayName = '';
  let savedUsername = '';
  let savedEmail = '';
  let savedPassword = '';
  let savedResetId = '';
  let savedResetCode = '';
  let savedNewPass = '';

  const captureInputs = () => {
    const dn = container.querySelector<HTMLInputElement>('#auth-display-name');
    const un = container.querySelector<HTMLInputElement>('#auth-username');
    const em = container.querySelector<HTMLInputElement>('#auth-email');
    const pw = container.querySelector<HTMLInputElement>('#auth-password');
    const ri = container.querySelector<HTMLInputElement>('#auth-reset-id');
    const rc = container.querySelector<HTMLInputElement>('#auth-reset-code');
    const np = container.querySelector<HTMLInputElement>('#auth-reset-newpw');
    if (dn) savedDisplayName = dn.value;
    if (un) savedUsername = un.value;
    if (em) savedEmail = em.value;
    if (pw) savedPassword = pw.value;
    if (ri) savedResetId = ri.value;
    if (rc) savedResetCode = rc.value;
    if (np) savedNewPass = np.value;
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

    const formBodyHtml =
      mode === 'forgot'
        ? forgotStep === 'request'
          ? `
            <div class="stack-sm">
              <h2 style="margin:0">${isId ? 'Lupa Kata Sandi' : 'Forgot Password'}</h2>
              <p class="small muted" style="margin:0">${
                isId
                  ? 'Masukkan username atau email terdaftar. Kode pemulihan 6 digit akan dikirim ke email kamu.'
                  : 'Enter your username or registered email. A 6-digit recovery code will be sent to your email.'
              }</p>
              <div class="field">
                <label for="auth-reset-id">${isId ? 'Username atau Email' : 'Username or Email'}</label>
                <input id="auth-reset-id" class="input" type="text" placeholder="${isId ? 'contoh: hafi atau email@kamu.com' : 'e.g. username or email'}" autocapitalize="none" value="${escapeHtml(savedResetId || savedUsername)}" required />
              </div>
              ${infoMsg ? `<div class="panel-alt small">${escapeHtml(infoMsg)}</div>` : ''}
              ${errorMsg ? `<div class="panel-fault small">${escapeHtml(errorMsg)}</div>` : ''}
              <button id="auth-submit-btn" type="submit" class="btn btn-primary btn-full" ${busy ? 'disabled' : ''}>
                ${busy ? (isId ? 'Mengirim kode...' : 'Sending code...') : isId ? 'Kirim Kode ke Email' : 'Send Code to Email'}
              </button>
              <div class="row-between">
                <button id="auth-have-code-btn" type="button" class="hw2-more-link">${isId ? 'Sudah punya kode 6 digit?' : 'Already have a code?'}</button>
                <button id="auth-back-login-btn" type="button" class="hw2-more-link">${isId ? '← Kembali Masuk' : '← Back to Sign In'}</button>
              </div>
            </div>
          `
          : `
            <div class="stack-sm">
              <h2 style="margin:0">${isId ? 'Masukkan Kode Email' : 'Enter Email Code'}</h2>
              <p class="small muted" style="margin:0">${
                isId
                  ? 'Masukkan kode 6 digit dari email (cek Inbox / Spam) dan buat kata sandi baru.'
                  : 'Enter the 6-digit code sent to your email (check Inbox / Spam) and set a new password.'
              }</p>
              <div class="field">
                <label for="auth-reset-id">${isId ? 'Username atau Email' : 'Username or Email'}</label>
                <input id="auth-reset-id" class="input" type="text" autocapitalize="none" value="${escapeHtml(savedResetId)}" required />
              </div>
              <div class="field">
                <label for="auth-reset-code">${isId ? 'Kode 6 Digit dari Email' : '6-Digit Email Code'}</label>
                <input id="auth-reset-code" class="input tabular" type="text" inputmode="numeric" maxlength="6" placeholder="123456" value="${escapeHtml(savedResetCode)}" required />
              </div>
              <div class="field">
                <label for="auth-reset-newpw">${isId ? 'Kata Sandi Baru' : 'New Password'}</label>
                <div class="pw-input-wrap">
                  <input id="auth-reset-newpw" class="input" type="${showPassword ? 'text' : 'password'}" minlength="6" maxlength="72" placeholder="${isId ? 'Minimal 6 karakter' : 'Min 6 characters'}" autocomplete="new-password" value="${escapeHtml(savedNewPass)}" required />
                  <button id="auth-toggle-pw" type="button" class="pw-toggle-btn">${showPassword ? (isId ? 'Tutup' : 'Hide') : isId ? 'Lihat' : 'Show'}</button>
                </div>
              </div>
              ${infoMsg ? `<div class="panel-alt small">${escapeHtml(infoMsg)}</div>` : ''}
              ${errorMsg ? `<div class="panel-fault small">${escapeHtml(errorMsg)}</div>` : ''}
              <button id="auth-submit-btn" type="submit" class="btn btn-primary btn-full" ${busy ? 'disabled' : ''}>
                ${busy ? (isId ? 'Menyimpan...' : 'Saving...') : isId ? 'Simpan Kata Sandi Baru' : 'Save New Password'}
              </button>
              <div class="row-between">
                <button id="auth-resend-code-btn" type="button" class="hw2-more-link">${isId ? 'Kirim Ulang Kode' : 'Resend Code'}</button>
                <button id="auth-back-login-btn" type="button" class="hw2-more-link">${isId ? '← Kembali Masuk' : '← Back to Sign In'}</button>
              </div>
            </div>
          `
        : `
          ${
            mode === 'register'
              ? `<div class="field">
                  <label for="auth-display-name">${isId ? 'Nama Tampilan' : 'Display Name'}</label>
                  <input id="auth-display-name" class="input" type="text" maxlength="32" placeholder="${isId ? 'Nama kamu' : 'Your name'}" autocomplete="name" value="${escapeHtml(savedDisplayName)}" required />
                </div>
                <div class="field">
                  <label for="auth-email">${isId ? 'Email Pemulihan (Wajib untuk Lupa Sandi)' : 'Recovery Email (Required)'}</label>
                  <input id="auth-email" class="input" type="email" maxlength="120" placeholder="nama@email.com" autocomplete="email" autocapitalize="none" value="${escapeHtml(savedEmail)}" required />
                </div>`
              : ''
          }
          <div class="field">
            <label for="auth-username">${mode === 'login' ? (isId ? 'Username atau Email' : 'Username or Email') : 'Username'}</label>
            <input id="auth-username" class="input" type="text" maxlength="120" placeholder="${mode === 'login' ? (isId ? 'username atau email@kamu.com' : 'username or email') : isId ? 'contoh: nama_kamu' : 'e.g. username'}" autocomplete="username" autocapitalize="none" value="${escapeHtml(savedUsername)}" required />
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

          ${infoMsg ? `<div class="panel-alt small">${escapeHtml(infoMsg)}</div>` : ''}
          ${errorMsg ? `<div class="panel-fault small">${escapeHtml(errorMsg)}</div>` : ''}

          <button id="auth-submit-btn" type="submit" class="btn btn-primary btn-full" ${busy ? 'disabled' : ''}>
            ${busy ? (isId ? 'Memproses...' : 'Please wait...') : mode === 'register' ? (isId ? 'Buat Akun' : 'Create Account') : (isId ? 'Masuk' : 'Sign In')}
          </button>
        `;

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
          ${
            mode !== 'forgot'
              ? `<div class="auth-mode-tabs">
                  <button id="auth-tab-login" type="button" class="pill-tab ${mode === 'login' ? 'is-active' : ''}" style="flex:1">${isId ? 'Masuk' : 'Sign In'}</button>
                  <button id="auth-tab-register" type="button" class="pill-tab ${mode === 'register' ? 'is-active' : ''}" style="flex:1">${isId ? 'Buat Akun' : 'Create Account'}</button>
                </div>`
              : ''
          }

          <form id="auth-form" class="stack-sm">
            ${formBodyHtml}
          </form>

          ${
            mode === 'login'
              ? `<button id="auth-forgot-btn" type="button" class="hw2-more-link" style="align-self:center;margin-top:2px">
                  ${isId ? 'Lupa kata sandi? Reset via Email' : 'Forgot password? Reset via Email'}
                </button>`
              : mode === 'register'
                ? `<p class="small muted" style="text-align:center;margin:2px 0 0">
                    ${isId ? 'Email wajib diisi agar kamu bisa reset kata sandi sendiri kapan saja.' : 'Recovery email is required so you can reset your password anytime.'}
                  </p>`
                : ''
          }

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
      infoMsg = '';
      paint();
    });

    container.querySelector('#auth-forgot-btn')?.addEventListener('click', () => {
      captureInputs();
      mode = 'forgot';
      forgotStep = 'request';
      savedResetId = savedUsername;
      errorMsg = '';
      infoMsg = '';
      paint();
    });

    container.querySelector('#auth-have-code-btn')?.addEventListener('click', () => {
      captureInputs();
      forgotStep = 'confirm';
      errorMsg = '';
      paint();
    });

    container.querySelector('#auth-resend-code-btn')?.addEventListener('click', () => {
      captureInputs();
      forgotStep = 'request';
      errorMsg = '';
      infoMsg = '';
      paint();
    });

    container.querySelector('#auth-back-login-btn')?.addEventListener('click', () => {
      captureInputs();
      mode = 'login';
      errorMsg = '';
      infoMsg = '';
      paint();
    });

    container.querySelector('#auth-skip-btn')?.addEventListener('click', () => {
      callbacks.onContinueOffline();
    });

    container.querySelector<HTMLFormElement>('#auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      captureInputs();

      busy = true;
      errorMsg = '';
      infoMsg = '';
      paint();

      if (mode === 'forgot') {
        if (forgotStep === 'request') {
          const res = await ctx.syncClient.requestPasswordReset(savedResetId.trim());
          busy = false;
          if (!res.ok) {
            errorMsg = res.error ?? (isId ? 'Gagal mengirim kode.' : 'Failed to send code.');
          } else {
            forgotStep = 'confirm';
            infoMsg =
              res.message ??
              (isId
                ? 'Kode 6 digit sudah dikirim ke email terdaftar (cek Inbox / Spam).'
                : 'A 6-digit code was sent to your registered email (check Inbox / Spam).');
          }
          paint();
          return;
        }
        const res = await ctx.syncClient.confirmPasswordReset(
          savedResetId.trim(),
          savedResetCode.trim(),
          savedNewPass,
        );
        busy = false;
        if (!res.ok) {
          errorMsg = res.error ?? (isId ? 'Kode salah atau kadaluarsa.' : 'Invalid or expired code.');
          paint();
          return;
        }
        mode = 'login';
        savedUsername = savedResetId.trim();
        savedPassword = '';
        savedResetCode = '';
        savedNewPass = '';
        infoMsg = isId
          ? 'Kata sandi berhasil diperbarui! Silakan masuk dengan sandi barumu.'
          : 'Password updated! Sign in with your new password.';
        paint();
        return;
      }

      const username = savedUsername.trim();
      const email = savedEmail.trim();
      const password = savedPassword;
      const displayName = savedDisplayName.trim();

      const res =
        mode === 'register'
          ? await ctx.syncClient.register(username, displayName, email, password, ctx.store)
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
        errorMsg = res.error ?? (isId ? 'Gagal masuk. Periksa username/email & sandi.' : 'Authentication failed.');
        paint();
        return;
      }

      await callbacks.onAuthenticated();
    });
  };

  paint();
}
