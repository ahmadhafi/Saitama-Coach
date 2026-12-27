import type { ReducedReason, StrengthExerciseId, ThemePreference } from '../../domain/types';
import { EXERCISE_CATALOG } from '../../domain/exercises';
import type { AppContext } from '../context';

export function renderSettingsView(
  container: HTMLElement,
  ctx: AppContext,
  applyTheme: (pref: ThemePreference) => void,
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
    ? sync.signedIn
      ? `
        <div class="panel stack-sm">
          <div class="kicker">Cross-Device Server Sync</div>
          <h2>cPanel Sync Active</h2>
          <p class="small muted">Connected to your cPanel Node.js server. Workouts, runs, and settings save locally first and auto-sync between your phone and laptop.${sync.lastSyncedISO ? ` Last synced: ${sync.lastSyncedISO.slice(0, 19).replace('T', ' ')}` : ''}</p>
          <div class="row">
            <button id="btn-settings-sync-now" class="btn btn-primary btn-sm">Sync Now</button>
            <button id="btn-settings-signout" class="btn btn-sm">Sign Out PIN</button>
            <span id="sync-status-msg" class="small muted"></span>
          </div>
        </div>
      `
      : `
        <div class="panel stack-sm">
          <div class="kicker">Cross-Device Server Sync</div>
          <h2>${sync.pinConfigured ? 'Sign In With Your PIN' : 'Set Up Your Personal Sync PIN'}</h2>
          <p class="small muted">${
            sync.pinConfigured
              ? 'Enter your personal PIN to sync training logs between this device and your cPanel server.'
              : 'Create a 4-32 character personal PIN once to protect your training database on cPanel. Use the same PIN on your phone and laptop.'
          }</p>
          <div class="row">
            <input id="sync-pin-input" class="input" type="password" inputmode="numeric" placeholder="Enter PIN (min 4 chars)" style="max-width:240px" />
            <button id="btn-sync-auth" class="btn btn-primary btn-sm">${sync.pinConfigured ? 'Sign In & Sync' : 'Create PIN & Sync'}</button>
          </div>
          <div id="sync-status-msg" class="small muted">${sync.lastError ?? ''}</div>
        </div>
      `
    : `
      <div class="panel stack-sm">
        <div class="kicker">Storage Status</div>
        <h2>Local Device Storage (IndexedDB)</h2>
        <p class="small muted">Your workouts and runs are saved locally on this device. To enable automatic sync between your Android phone and laptop, run <code>server.cjs</code> via cPanel Setup Node.js App (or use JSON Backup Export/Import below).</p>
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

  container.querySelector('#btn-sync-auth')?.addEventListener('click', async () => {
    const pin = container.querySelector<HTMLInputElement>('#sync-pin-input')?.value.trim() ?? '';
    const msgEl = container.querySelector('#sync-status-msg');
    if (pin.length < 4) {
      if (msgEl) msgEl.textContent = 'PIN must be at least 4 characters.';
      return;
    }
    const res = sync.pinConfigured
      ? await ctx.syncClient.loginPin(pin)
      : await ctx.syncClient.setupPin(pin);
    if (!res.ok) {
      if (msgEl) msgEl.textContent = res.error ?? 'Authentication failed.';
      return;
    }
    await ctx.syncClient.pullAndMerge(ctx.store);
    await ctx.syncClient.pushNow(ctx.store);
    await ctx.refreshState(false);
    renderSettingsView(container, ctx, applyTheme);
  });

  container.querySelector('#btn-settings-sync-now')?.addEventListener('click', async () => {
    const msgEl = container.querySelector('#sync-status-msg');
    if (msgEl) msgEl.textContent = 'Syncing...';
    await ctx.syncClient.pullAndMerge(ctx.store);
    const ok = await ctx.syncClient.pushNow(ctx.store);
    await ctx.refreshState(false);
    if (msgEl) msgEl.textContent = ok ? 'Synced cleanly.' : 'Sync failed (offline).';
    renderSettingsView(container, ctx, applyTheme);
  });

  container.querySelector('#btn-settings-signout')?.addEventListener('click', () => {
    ctx.syncClient.signOut();
    renderSettingsView(container, ctx, applyTheme);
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
