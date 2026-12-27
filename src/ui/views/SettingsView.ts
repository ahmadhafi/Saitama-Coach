import type { ReducedReason, StrengthExerciseId, ThemePreference } from '../../domain/types';
import { EXERCISE_CATALOG } from '../../domain/exercises';
import type { AppContext } from '../context';

export function renderSettingsView(
  container: HTMLElement,
  ctx: AppContext,
  applyTheme: (pref: ThemePreference) => void,
  onRequireAuth?: () => void,
): void {
  const p = ctx.profile;
  const sync = ctx.syncClient.getStatus();
  const weightIds: StrengthExerciseId[] = [
    'goblet_squat',
    'floor_press',
    'one_arm_row',
    'rdl',
    'reverse_lunge',
    'overhead_press',
    'glute_bridge',
  ];

  const syncSectionHtml = sync.available
    ? sync.signedIn && sync.user
      ? `
        <div class="panel stack-sm">
          <div class="kicker">Account & Partner Sync</div>
          <div class="row-between">
            <div>
              <h2 style="margin:0">${sync.user.displayName}</h2>
              <div class="small muted">@${sync.user.username} &bull; Synced with cPanel Server${sync.lastSyncedISO ? ` (${sync.lastSyncedISO.slice(0, 16).replace('T', ' ')})` : ''}</div>
            </div>
          </div>
          <p class="small muted" style="margin:0">Your workouts, weights, and runs are stored privately under your account, and your training summary appears on the Together dashboard in Report.</p>
          <div class="row">
            <button id="btn-settings-sync-now" class="btn btn-primary btn-sm">Sync Now</button>
            <button id="btn-settings-signout" class="btn btn-sm btn-pill">Sign Out / Switch Account</button>
            <span id="sync-status-msg" class="small muted"></span>
          </div>
          <details>
            <summary class="small">Change password</summary>
            <div class="stack-sm" style="margin-top:8px">
              <input id="pw-old" class="input" type="password" placeholder="Current password" autocomplete="current-password" />
              <input id="pw-new" class="input" type="password" placeholder="New password (min 6)" autocomplete="new-password" />
              <button id="btn-pw-save" class="btn btn-sm btn-pill">Save Password</button>
              <span id="pw-msg" class="small muted"></span>
            </div>
          </details>
        </div>
        ${sync.user.isAdmin ? `
        <div class="panel stack-sm">
          <div class="kicker">Admin</div>
          <h2 style="margin:0">Members</h2>
          <p class="small muted" style="margin:0">Approve new sign-ups, rename members, or set a new password for anyone who forgot theirs.</p>
          <div id="admin-list" class="stack-sm small muted">Loading...</div>
        </div>` : ''}
      `
      : `
        <div class="panel stack-sm">
          <div class="kicker">Account & Partner Sync</div>
          <h2>Sign In or Create Account</h2>
          <p class="small muted">Sign in with your own username and password so you and your partner each have separate progress and appear on the Together dashboard.</p>
          <div class="row">
            <button id="btn-open-auth-screen" class="btn btn-primary btn-sm">Sign In / Create Account</button>
          </div>
        </div>
      `
    : `
      <div class="panel stack-sm">
        <div class="kicker">Storage Status</div>
        <h2>Local Device Storage (IndexedDB)</h2>
        <p class="small muted">Your workouts and runs are saved locally on this device. When connected to your cPanel Node.js server, you can sign in with separate accounts and track progress together.</p>
      </div>
    `;

  const androidBridge = (window as unknown as { SaitamaAndroid?: { changeServerUrl: () => void } })
    .SaitamaAndroid;
  const androidSectionHtml = androidBridge
    ? `
      <div class="panel stack-sm">
        <div class="kicker">Android Focus App</div>
        <div class="row-between">
          <div>
            <h2 style="margin:0">Screen-Awake Mode Active</h2>
            <p class="small muted" style="margin:4px 0 0">Screen stays awake during workouts and camera access is bridged natively.</p>
          </div>
          <button id="btn-android-change-url" class="btn btn-sm btn-pill">Change Server URL</button>
        </div>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="stack">
      ${androidSectionHtml}
      ${syncSectionHtml}

      <div class="panel stack-sm">
        <div class="kicker">Profile & Baseline Test</div>
        <h1>Settings</h1>
        <p class="small muted">Saved locally in IndexedDB and synced automatically when signed in to your cPanel server.</p>

        <h3>Baseline Test (sets Week 1 Saitama finisher to half of max)</h3>
        <div class="grid-2">
          <div class="field">
            <label for="base-pu">Max unbroken push-ups</label>
            <input id="base-pu" class="input tabular" type="number" min="1" max="150" value="${p.baseline?.maxPushups ?? 12}" />
          </div>
          <div class="field">
            <label for="base-sq">Max unbroken squats</label>
            <input id="base-sq" class="input tabular" type="number" min="1" max="200" value="${p.baseline?.maxSquats ?? 24}" />
          </div>
          <div class="field">
            <label for="base-su">Max unbroken sit-ups</label>
            <input id="base-su" class="input tabular" type="number" min="1" max="150" value="${p.baseline?.maxSitups ?? 16}" />
          </div>
          <div class="field">
            <label for="set-height">Height (cm)</label>
            <input id="set-height" class="input tabular" type="number" min="100" max="230" value="${p.heightCm}" />
          </div>
        </div>

        <hr class="divider" />

        <h3>Dumbbells & Reduced Mode</h3>
        <div class="grid-2">
          <div class="field">
            <label for="set-db-step">Smallest jump per dumbbell (kg)</label>
            <input id="set-db-step" class="input tabular" type="number" step="0.25" min="0.25" max="10" value="${p.dumbbellIncrementKg}" />
          </div>
          <div class="field">
            <label for="set-db-max">Max weight per dumbbell (kg)</label>
            <input id="set-db-max" class="input tabular" type="number" step="0.5" min="2" max="60" value="${p.maxDumbbellKg}" />
          </div>
          <div class="field">
            <label for="set-reduced">Reduced Mode (fasting weeks or illness)</label>
            <select id="set-reduced" class="select">
              <option value="off" ${!p.reducedMode.active ? 'selected' : ''}>Off (normal progression)</option>
              <option value="fasting" ${p.reducedMode.active && p.reducedMode.reason === 'fasting' ? 'selected' : ''}>Active — Fasting Week (-50% finisher, easy runs)</option>
              <option value="illness" ${p.reducedMode.active && p.reducedMode.reason === 'illness' ? 'selected' : ''}>Active — Illness / Recovery (-50% finisher, easy runs)</option>
            </select>
          </div>
          <div class="field">
            <label for="set-theme">Appearance</label>
            <select id="set-theme" class="select">
              <option value="system" ${p.theme === 'system' ? 'selected' : ''}>System default</option>
              <option value="light" ${p.theme === 'light' ? 'selected' : ''}>Light mode</option>
              <option value="dark" ${p.theme === 'dark' ? 'selected' : ''}>Dark mode</option>
            </select>
          </div>
        </div>

        <div class="row" style="margin-top:4px">
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-voice" type="checkbox" ${p.voiceEnabled ? 'checked' : ''} /> Voice coaching enabled</label>
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-debug" type="checkbox" ${p.debugOverlayDefault ? 'checked' : ''} /> Debug overlay on by default</label>
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-guide" type="checkbox" ${p.targetGuideDefault ? 'checked' : ''} /> Target form guide on by default</label>
        </div>

        <hr class="divider" />

        <h3>Current Working Dumbbell Weights (kg per dumbbell)</h3>
        <div class="grid-2">
          ${weightIds
            .map(
              (id) => `
              <div class="field">
                <label for="wt-${id}">${EXERCISE_CATALOG[id].name}</label>
                <input id="wt-${id}" class="input tabular" type="number" step="0.25" min="0" max="${p.maxDumbbellKg}" value="${p.workingWeightsKg[id] ?? 0}" />
              </div>`,
            )
            .join('')}
        </div>

        <div class="row" style="margin-top:8px">
          <button id="btn-save-settings" class="btn btn-primary">Save Settings</button>
          <button id="btn-export-json" class="btn">Export Backup (JSON)</button>
          <label class="btn" style="cursor:pointer">
            Import Backup (JSON)
            <input id="input-import-json" type="file" accept=".json,application/json" style="display:none" />
          </label>
          <span id="settings-status" class="small muted"></span>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btn-android-change-url')?.addEventListener('click', () => {
    androidBridge?.changeServerUrl();
  });

  container.querySelector('#btn-open-auth-screen')?.addEventListener('click', () => {
    onRequireAuth?.();
  });

  container.querySelector('#btn-settings-sync-now')?.addEventListener('click', async () => {
    const msgEl = container.querySelector('#sync-status-msg');
    if (msgEl) msgEl.textContent = 'Syncing...';
    await ctx.syncClient.pullAndMerge(ctx.store);
    const ok = await ctx.syncClient.pushNow(ctx.store);
    await ctx.refreshState(false);
    if (msgEl) msgEl.textContent = ok ? 'Synced cleanly.' : 'Sync failed (offline).';
    renderSettingsView(container, ctx, applyTheme, onRequireAuth);
  });

  container.querySelector('#btn-pw-save')?.addEventListener('click', async () => {
    const o = container.querySelector<HTMLInputElement>('#pw-old')?.value ?? '';
    const n = container.querySelector<HTMLInputElement>('#pw-new')?.value ?? '';
    const r = await ctx.syncClient.changePassword(o, n);
    const m = container.querySelector('#pw-msg');
    if (m) m.textContent = r.ok ? 'Password changed.' : (r.error ?? 'Failed.');
  });

  const adminList = container.querySelector<HTMLElement>('#admin-list');
  if (adminList) {
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const loadAdmin = async () => {
      const users = await ctx.syncClient.adminListUsers();
      if (!users) {
        adminList.textContent = 'Could not load members.';
        return;
      }
      adminList.innerHTML = users
        .map(
          (u) => `
        <div class="panel stack-sm" data-uid="${u.id}">
          <div class="row-between">
            <strong>${esc(u.displayName)} <span class="muted">@${esc(u.username)}${u.isAdmin ? ' (admin)' : ''}</span></strong>
            <span>${u.pending ? 'Pending' : 'Active'}</span>
          </div>
          <div class="row">
            ${u.pending ? '<button class="btn btn-primary btn-sm" data-act="approve">Approve</button>' : ''}
            ${u.id !== sync.user?.id ? `<button class="btn btn-sm btn-pill" data-act="reject">${u.pending ? 'Reject' : 'Remove'}</button>` : ''}
          </div>
          <details>
            <summary class="small">Recover / edit</summary>
            <div class="stack-sm" style="margin-top:8px">
              <input class="input" data-f="username" placeholder="New username (optional)" autocapitalize="none" />
              <input class="input" data-f="displayName" placeholder="New display name (optional)" />
              <input class="input" data-f="newPassword" type="text" placeholder="New password (optional)" />
              <button class="btn btn-sm btn-pill" data-act="update">Save Changes</button>
              <span class="small muted" data-msg></span>
            </div>
          </details>
        </div>`,
        )
        .join('');
      adminList.querySelectorAll<HTMLButtonElement>('button[data-act]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const card = btn.closest<HTMLElement>('[data-uid]');
          if (!card) return;
          const id = card.dataset.uid ?? '';
          const act = btn.dataset.act as 'approve' | 'reject' | 'update';
          if (act === 'reject' && !confirm('Remove this account? Their data stays on the server but they cannot sign in.')) return;
          const val = (f: string) => card.querySelector<HTMLInputElement>(`[data-f="${f}"]`)?.value.trim() ?? '';
          const r = await ctx.syncClient.adminAction(
            act,
            act === 'update'
              ? { id, username: val('username'), displayName: val('displayName'), newPassword: val('newPassword') }
              : { id },
          );
          if (!r.ok) {
            const msg = card.querySelector('[data-msg]');
            if (msg) msg.textContent = r.error ?? 'Failed.';
            return;
          }
          await loadAdmin();
        });
      });
    };
    void loadAdmin();
  }

  container.querySelector('#btn-settings-signout')?.addEventListener('click', async () => {
    await ctx.syncClient.signOut(ctx.store);
    await ctx.refreshState(false);
    if (onRequireAuth) onRequireAuth();
    else renderSettingsView(container, ctx, applyTheme, onRequireAuth);
  });

  container.querySelector('#btn-save-settings')?.addEventListener('click', async () => {
    const reducedVal = container.querySelector<HTMLSelectElement>('#set-reduced')?.value ?? 'off';
    const themeVal = (container.querySelector<HTMLSelectElement>('#set-theme')?.value ?? 'system') as ThemePreference;
    const nextWeights = { ...p.workingWeightsKg };
    const maxKg = Math.max(2, Number(container.querySelector<HTMLInputElement>('#set-db-max')?.value ?? 20));
    for (const id of weightIds) {
      const val = Number(container.querySelector<HTMLInputElement>(`#wt-${id}`)?.value ?? 0);
      nextWeights[id] = Math.min(maxKg, Math.max(0, val));
    }

    const nextProfile = {
      ...p,
      heightCm: Number(container.querySelector<HTMLInputElement>('#set-height')?.value ?? 165),
      dumbbellIncrementKg: Math.max(
        0.25,
        Number(container.querySelector<HTMLInputElement>('#set-db-step')?.value ?? 1.25),
      ),
      maxDumbbellKg: maxKg,
      theme: themeVal,
      voiceEnabled: Boolean(container.querySelector<HTMLInputElement>('#set-voice')?.checked),
      debugOverlayDefault: Boolean(container.querySelector<HTMLInputElement>('#set-debug')?.checked),
      targetGuideDefault: Boolean(container.querySelector<HTMLInputElement>('#set-guide')?.checked),
      reducedMode: {
        active: reducedVal !== 'off',
        reason: (reducedVal === 'illness' ? 'illness' : 'fasting') as ReducedReason,
      },
      baseline: {
        completedDateISO: ctx.todayISO,
        maxPushups: Math.max(1, Math.round(Number(container.querySelector<HTMLInputElement>('#base-pu')?.value ?? 12))),
        maxSquats: Math.max(1, Math.round(Number(container.querySelector<HTMLInputElement>('#base-sq')?.value ?? 24))),
        maxSitups: Math.max(1, Math.round(Number(container.querySelector<HTMLInputElement>('#base-su')?.value ?? 16))),
      },
      workingWeightsKg: nextWeights,
    };

    await ctx.store.saveProfile(nextProfile);
    ctx.voiceCoach.setEnabled(nextProfile.voiceEnabled);
    applyTheme(nextProfile.theme);
    await ctx.refreshState(true);

    const status = container.querySelector('#settings-status');
    if (status) status.textContent = 'Settings saved.';
  });

  container.querySelector('#btn-export-json')?.addEventListener('click', async () => {
    const json = await ctx.store.exportAllJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saitama-backup-${ctx.todayISO}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  container.querySelector<HTMLInputElement>('#input-import-json')?.addEventListener('change', async (e) => {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    const status = container.querySelector('#settings-status');
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      await ctx.store.importAllState(parsed);
      await ctx.refreshState(true);
      if (status) status.textContent = 'Backup imported and synced.';
      renderSettingsView(container, ctx, applyTheme);
    } catch {
      if (status) status.textContent = 'Invalid JSON backup file.';
    }
  });
}
