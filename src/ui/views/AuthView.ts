import type { AppContext } from '../context';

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

  const paint = () => {
    status = ctx.syncClient.getStatus();
    const serverOfflineBanner = !status.available
      ? `<div class="panel-fault small stack-sm">
          <div>Account server is not connected yet (<code>/api/health</code> unreachable). Make sure the cPanel Node.js app is running to sign in and sync separate accounts.</div>
          <button id="auth-retry-btn" type="button" class="btn btn-sm btn-pill" ${busy ? 'disabled' : ''}>Retry Connection</button>
        </div>`
      : '';

    container.innerHTML = `
      <div class="auth-shell">
        <div class="hw-hero tone-cobalt" style="min-height:140px">
          <img class="hw-card-bg" src="./images/hero-saitama.jpg" alt="Saitama Coach" />
          <div class="hw-card-scrim"></div>
          <div class="hw-card-content">
            <div class="hw-hero-kicker">HOME WORKOUT &nbsp;|&nbsp; TRAIN TOGETHER</div>
            <div>
              <h1 style="margin:0;color:#fff">Saitama Coach</h1>
              <p class="hw-card-sub">Separate accounts, personal AI posture progress, and a shared partner dashboard to push each other.</p>
            </div>
          </div>
        </div>

        <div class="panel stack-sm">
          ${serverOfflineBanner}
          <div class="auth-mode-tabs">
            <button id="auth-tab-login" class="pill-tab ${mode === 'login' ? 'is-active' : ''}" style="flex:1">Sign In</button>
            <button id="auth-tab-register" class="pill-tab ${mode === 'register' ? 'is-active' : ''}" style="flex:1">Create Account</button>
          </div>

          <form id="auth-form" class="stack-sm">
            ${
              mode === 'register'
                ? `<div class="field">
                    <label for="auth-display-name">Display Name (shown on Together dashboard)</label>
                    <input id="auth-display-name" class="input" type="text" maxlength="32" placeholder="e.g. Hafi or Lila" autocomplete="name" required />
                  </div>`
                : ''
            }
            <div class="field">
              <label for="auth-username">Username</label>
              <input id="auth-username" class="input" type="text" maxlength="24" placeholder="e.g. hafi" autocomplete="username" autocapitalize="none" required />
            </div>
            <div class="field">
              <label for="auth-password">Password</label>
              <input id="auth-password" class="input" type="password" minlength="6" maxlength="72" placeholder="Minimum 6 characters" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}" required />
            </div>

            ${infoMsg ? `<div class="panel small">${infoMsg}</div>` : ''}
            ${errorMsg ? `<div class="panel-fault small">${errorMsg}</div>` : ''}

            <button id="auth-submit-btn" type="submit" class="btn btn-primary btn-full" ${busy ? 'disabled' : ''}>
              ${busy ? 'Please wait...' : mode === 'register' ? 'Create Account & Start' : 'Sign In'}
            </button>
          </form>

          <p class="small muted" style="text-align:center;margin:4px 0 0">
            ${
              mode === 'register'
                ? 'The first account on this server becomes the admin. Every later account needs admin approval before it can sign in.'
                : 'Forgot your password or username? Ask the admin to reset it in Settings.'
            }
          </p>

          <button id="auth-skip-btn" class="btn btn-sm btn-pill" style="align-self:center;margin-top:4px">
            Continue Offline (Local Only)
          </button>
        </div>
      </div>
    `;

    container.querySelector('#auth-retry-btn')?.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      errorMsg = '';
      infoMsg = 'Checking server connection...';
      paint();
      const next = await ctx.syncClient.checkHealth();
      busy = false;
      if (next.available) {
        infoMsg = 'Connected to account server.';
        mode = next.hasUsers ? 'login' : 'register';
      } else {
        infoMsg = '';
        errorMsg = 'Server still unreachable (/api/health did not respond).';
      }
      paint();
    });
    container.querySelector('#auth-tab-login')?.addEventListener('click', () => {
      mode = 'login';
      errorMsg = '';
      infoMsg = '';
      paint();
    });
    container.querySelector('#auth-tab-register')?.addEventListener('click', () => {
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
      const username =
        container.querySelector<HTMLInputElement>('#auth-username')?.value.trim() ?? '';
      const password =
        container.querySelector<HTMLInputElement>('#auth-password')?.value ?? '';
      const displayName =
        container.querySelector<HTMLInputElement>('#auth-display-name')?.value.trim() ?? '';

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
        infoMsg = 'Account created. Ask the admin to approve it, then sign in.';
        paint();
        return;
      }
      if (!res.ok) {
        errorMsg = res.error ?? 'Authentication failed.';
        paint();
        return;
      }

      await callbacks.onAuthenticated();
    });
  };

  paint();
}
