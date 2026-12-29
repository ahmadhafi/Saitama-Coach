import type { ReducedReason, StrengthExerciseId, ThemePreference } from '../../domain/types';
import { EXERCISE_CATALOG } from '../../domain/exercises';
import { getLang, setLang, t, type AppLanguage } from '../../i18n/translations';
import type { AppContext } from '../context';
import { downloadTextFile, escapeHtml } from '../utils/html';

export function renderSettingsView(
  container: HTMLElement,
  ctx: AppContext,
  applyTheme: (pref: ThemePreference) => void,
  onRequireAuth?: () => void,
): void {
  const p = ctx.profile;
  const sync = ctx.syncClient.getStatus();
  const isId = getLang() === 'id';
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
          <div class="kicker">${isId ? 'Akun' : 'Account'}</div>
          <div class="row-between">
            <div>
              <h2 style="margin:0">${escapeHtml(sync.user.displayName)}</h2>
              <div class="small muted">@${escapeHtml(sync.user.username)}${sync.lastSyncedISO ? ` &bull; ${escapeHtml(sync.lastSyncedISO.slice(0, 16).replace('T', ' '))}` : ''}</div>
            </div>
          </div>
          <div class="row">
            <button id="btn-settings-sync-now" class="btn btn-primary btn-sm">${isId ? 'Sinkron Sekarang' : 'Sync Now'}</button>
            <button id="btn-settings-signout" class="btn btn-sm btn-pill">${isId ? 'Keluar' : 'Sign Out'}</button>
            <span id="sync-status-msg" class="small muted"></span>
          </div>
          <details>
            <summary class="small">${isId ? 'Ubah kata sandi' : 'Change password'}</summary>
            <div class="stack-sm" style="margin-top:8px">
              <input id="pw-old" class="input" type="password" placeholder="${isId ? 'Kata sandi saat ini' : 'Current password'}" autocomplete="current-password" />
              <input id="pw-new" class="input" type="password" placeholder="${isId ? 'Kata sandi baru (min 6)' : 'New password (min 6)'}" autocomplete="new-password" />
              <button id="btn-pw-save" class="btn btn-sm btn-pill">${isId ? 'Simpan Sandi' : 'Save Password'}</button>
              <span id="pw-msg" class="small muted"></span>
            </div>
          </details>
        </div>
        ${sync.user.isAdmin ? `
        <div class="panel stack-sm">
          <div class="kicker">Admin</div>
          <h2 style="margin:0">${isId ? 'Anggota' : 'Members'}</h2>
          <div id="admin-list" class="stack-sm small muted">${isId ? 'Memuat...' : 'Loading...'}</div>
        </div>` : ''}
      `
      : `
        <div class="panel stack-sm">
          <div class="kicker">${isId ? 'Akun' : 'Account'}</div>
          <h2>${isId ? 'Masuk' : 'Sign In'}</h2>
          <div class="row">
            <button id="btn-open-auth-screen" class="btn btn-primary btn-sm">${isId ? 'Masuk / Buat Akun' : 'Sign In / Create Account'}</button>
          </div>
        </div>
      `
    : `
      <div class="panel stack-sm">
        <div class="kicker">${isId ? 'Penyimpanan' : 'Storage'}</div>
        <h2>${isId ? 'Lokal di Perangkat' : 'Local Only'}</h2>
      </div>
    `;

  const androidBridge = (
    window as unknown as {
      SaitamaAndroid?: {
        changeServerUrl?: () => void;
        reloadLatest?: () => void;
      };
    }
  ).SaitamaAndroid;
  const androidSectionHtml = androidBridge
    ? `
      <div class="panel stack-sm">
        <div class="kicker">Android APK</div>
        <div class="row-between">
          <h2 style="margin:0">${isId ? 'Mode Fokus & Suara Native Aktif' : 'Focus Mode & Native Voice Active'}</h2>
        </div>
        <div class="row">
          <button id="btn-android-reload" class="btn btn-sm btn-pill btn-primary">${isId ? 'Muat Versi Terbaru' : 'Force Refresh App'}</button>
          <button id="btn-android-change-url" class="btn btn-sm btn-pill">${isId ? 'Ganti URL Server' : 'Change Server URL'}</button>
        </div>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="stack">
      ${androidSectionHtml}
      ${syncSectionHtml}

      <div class="panel stack-sm">
        <div class="kicker">${isId ? 'Profil & Tes Awal' : 'Profile & Baseline Test'}</div>
        <h1>${isId ? 'Pengaturan' : 'Settings'}</h1>
        <p class="small muted">${
          isId
            ? 'Tersimpan lokal di perangkat dan otomatis tersinkron ke server saat masuk akun.'
            : 'Saved locally in IndexedDB and synced automatically when signed in to your server.'
        }</p>

        <h3>${isId ? 'Tes Dasar (Baseline)' : 'Baseline Test (sets Week 1 finisher to half of max)'}</h3>
        <div class="grid-2">
          <div class="field">
            <label for="base-pu">${isId ? 'Maksimal push-up tanpa henti' : 'Max unbroken push-ups'}</label>
            <input id="base-pu" class="input tabular" type="number" min="1" max="150" value="${p.baseline?.maxPushups ?? 12}" />
          </div>
          <div class="field">
            <label for="base-sq">${isId ? 'Maksimal squat tanpa henti' : 'Max unbroken squats'}</label>
            <input id="base-sq" class="input tabular" type="number" min="1" max="200" value="${p.baseline?.maxSquats ?? 24}" />
          </div>
          <div class="field">
            <label for="base-su">${isId ? 'Maksimal sit-up tanpa henti' : 'Max unbroken sit-ups'}</label>
            <input id="base-su" class="input tabular" type="number" min="1" max="150" value="${p.baseline?.maxSitups ?? 16}" />
          </div>
          <div class="field">
            <label for="set-height">${isId ? 'Tinggi Badan (cm)' : 'Height (cm)'}</label>
            <input id="set-height" class="input tabular" type="number" min="100" max="230" value="${p.heightCm}" />
          </div>
        </div>

        <hr class="divider" />

        <h3>${isId ? 'Dumbbell, Tampilan & Suara AI' : 'Dumbbells, Appearance & AI Voice'}</h3>
        <div class="grid-2">
          <div class="field">
            <label for="set-db-step">${isId ? 'Kenaikan beban terkecil per dumbbell (kg)' : 'Smallest jump per dumbbell (kg)'}</label>
            <input id="set-db-step" class="input tabular" type="number" step="0.25" min="0.25" max="10" value="${p.dumbbellIncrementKg}" />
          </div>
          <div class="field">
            <label for="set-db-max">${isId ? 'Beban maks per dumbbell (kg)' : 'Max weight per dumbbell (kg)'}</label>
            <input id="set-db-max" class="input tabular" type="number" step="0.5" min="2" max="60" value="${p.maxDumbbellKg}" />
          </div>
          <div class="field">
            <label for="set-reduced">${isId ? 'Mode Ringan (puasa / pemulihan)' : 'Reduced Mode (fasting or illness)'}</label>
            <select id="set-reduced" class="select">
              <option value="off" ${!p.reducedMode.active ? 'selected' : ''}>${isId ? 'Mati (progres normal)' : 'Off (normal progression)'}</option>
              <option value="fasting" ${p.reducedMode.active && p.reducedMode.reason === 'fasting' ? 'selected' : ''}>${isId ? 'Aktif — Puasa (-50% beban/lari ringan)' : 'Active — Fasting Week (-50% finisher, easy runs)'}</option>
              <option value="illness" ${p.reducedMode.active && p.reducedMode.reason === 'illness' ? 'selected' : ''}>${isId ? 'Aktif — Pemulihan / Sakit' : 'Active — Illness / Recovery'}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-theme">${isId ? 'Tema Tampilan' : 'Appearance'}</label>
            <select id="set-theme" class="select">
              <option value="system" ${p.theme === 'system' ? 'selected' : ''}>${isId ? 'Ikuti sistem HP' : 'System default'}</option>
              <option value="light" ${p.theme === 'light' ? 'selected' : ''}>${isId ? 'Mode Terang (Light)' : 'Light mode'}</option>
              <option value="dark" ${p.theme === 'dark' ? 'selected' : ''}>${isId ? 'Mode Gelap (Dark)' : 'Dark mode'}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-lang">${t('language_label')}</label>
            <select id="set-lang" class="select">
              <option value="id" ${(p.language ?? getLang()) === 'id' ? 'selected' : ''}>Bahasa Indonesia (Panduan + Suara AI)</option>
              <option value="en" ${(p.language ?? getLang()) === 'en' ? 'selected' : ''}>English (Guide + AI Voice)</option>
            </select>
          </div>
        </div>

        <div class="row" style="margin-top:4px">
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-voice" type="checkbox" ${p.voiceEnabled ? 'checked' : ''} /> ${isId ? 'Aktifkan panduan suara AI' : 'Voice coaching enabled'}</label>
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-debug" type="checkbox" ${p.debugOverlayDefault ? 'checked' : ''} /> ${isId ? 'Overlay debug aktif otomatis' : 'Debug overlay on by default'}</label>
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-guide" type="checkbox" ${p.targetGuideDefault ? 'checked' : ''} /> ${isId ? 'Panduan pose aktif otomatis' : 'Target form guide on by default'}</label>
        </div>
        <div class="row">
          <button id="btn-test-voice" type="button" class="btn btn-sm btn-pill">${isId ? 'Tes Suara AI Sekarang' : 'Test AI Voice Now'}</button>
        </div>

        <hr class="divider" />

        <h3>${isId ? 'Beban Dumbbell Saat Ini (kg per dumbbell)' : 'Current Working Dumbbell Weights (kg per dumbbell)'}</h3>
        <div class="grid-2">
          ${weightIds
            .map(
              (id) => `
              <div class="field">
                <label for="wt-${id}">${escapeHtml(EXERCISE_CATALOG[id].name)}</label>
                <input id="wt-${id}" class="input tabular" type="number" step="0.25" min="0" max="${p.maxDumbbellKg}" value="${p.workingWeightsKg[id] ?? 0}" />
              </div>`,
            )
            .join('')}
        </div>

        <div class="row" style="margin-top:8px">
          <button id="btn-save-settings" class="btn btn-primary">${isId ? 'Simpan Pengaturan' : 'Save Settings'}</button>
          <button id="btn-export-json" class="btn">${isId ? 'Ekspor Backup (JSON)' : 'Export Backup (JSON)'}</button>
          <label class="btn" style="cursor:pointer">
            ${isId ? 'Impor Backup (JSON)' : 'Import Backup (JSON)'}
            <input id="input-import-json" type="file" accept=".json,application/json" style="display:none" />
          </label>
          <span id="settings-status" class="small muted"></span>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btn-android-change-url')?.addEventListener('click', () => {
    androidBridge?.changeServerUrl?.();
  });
  container.querySelector('#btn-android-reload')?.addEventListener('click', () => {
    androidBridge?.reloadLatest?.();
  });

  container.querySelector('#btn-test-voice')?.addEventListener('click', () => {
    const langSel = (container.querySelector<HTMLSelectElement>('#set-lang')?.value ?? getLang()) as AppLanguage;
    ctx.voiceCoach.setLanguage(langSel);
    ctx.voiceCoach.setEnabled(true);
    ctx.voiceCoach.speakImmediate('Voice guide on.');
  });

  container.querySelector('#btn-open-auth-screen')?.addEventListener('click', () => {
    onRequireAuth?.();
  });

  container.querySelector('#btn-settings-sync-now')?.addEventListener('click', async () => {
    const msg = container.querySelector('#sync-status-msg');
    if (msg) msg.textContent = isId ? 'Menyinkronkan...' : 'Syncing...';
    await ctx.syncClient.pullAndMerge(ctx.store);
    const ok = await ctx.syncClient.pushNow(ctx.store);
    await ctx.refreshState(false);
    if (msg) msg.textContent = ok ? (isId ? 'Tersinkron!' : 'Synced.') : (isId ? 'Gagal sinkron.' : 'Sync failed.');
  });

  container.querySelector('#btn-pw-save')?.addEventListener('click', async () => {
    const oldPw = container.querySelector<HTMLInputElement>('#pw-old')?.value ?? '';
    const newPw = container.querySelector<HTMLInputElement>('#pw-new')?.value ?? '';
    const msg = container.querySelector('#pw-msg');
    if (!oldPw || newPw.length < 6) {
      if (msg) msg.textContent = isId ? 'Sandi baru minimal 6 karakter.' : 'New password min 6 chars.';
      return;
    }
    if (msg) msg.textContent = isId ? 'Menyimpan...' : 'Saving...';
    const r = await ctx.syncClient.changePassword(oldPw, newPw);
    if (msg) msg.textContent = r.ok ? (isId ? 'Kata sandi diperbarui.' : 'Password updated.') : (r.error ?? (isId ? 'Gagal.' : 'Failed.'));
    if (r.ok) {
      const o = container.querySelector<HTMLInputElement>('#pw-old');
      const n = container.querySelector<HTMLInputElement>('#pw-new');
      if (o) o.value = '';
      if (n) n.value = '';
    }
  });

  if (sync.signedIn && sync.user?.isAdmin) {
    const loadAdmin = async () => {
      const list = container.querySelector('#admin-list');
      if (!list) return;
      const users = await ctx.syncClient.adminListUsers();
      if (!users) {
        list.textContent = isId ? 'Gagal memuat daftar anggota.' : 'Unable to load members.';
        return;
      }
      list.innerHTML = users
        .map(
          (u) => `
          <div class="panel-alt stack-sm" data-uid="${escapeHtml(u.id)}">
            <div class="row-between">
              <div>
                <strong>${escapeHtml(u.displayName)}</strong>
                <span class="small muted">@${escapeHtml(u.username)}</span>
              </div>
              <span class="small">${u.pending ? (isId ? 'Menunggu' : 'Pending') : u.isAdmin ? 'Admin' : (isId ? 'Aktif' : 'Active')}</span>
            </div>
            <div class="row">
              ${u.pending ? `<button class="btn btn-primary btn-sm" data-act="approve">${isId ? 'Setujui' : 'Approve'}</button>` : ''}
              ${!u.isAdmin ? `<button class="btn btn-sm" data-act="reject">${u.pending ? (isId ? 'Tolak' : 'Reject') : (isId ? 'Hapus' : 'Remove')}</button>` : ''}
            </div>
            <details>
              <summary class="small">${isId ? 'Ubah nama / reset sandi' : 'Edit / Reset password'}</summary>
              <div class="stack-sm" style="margin-top:8px">
                <input class="input" data-f="displayName" value="${escapeHtml(u.displayName)}" placeholder="${isId ? 'Nama tampilan' : 'Display name'}" />
                <input class="input" data-f="username" value="${escapeHtml(u.username)}" placeholder="Username" autocapitalize="none" />
                <input class="input" data-f="newPassword" type="password" placeholder="${isId ? 'Sandi baru (kosongkan jika tidak ubah)' : 'New password (leave blank to keep)'}" autocomplete="new-password" />
                <button class="btn btn-sm btn-pill" data-act="update">${isId ? 'Simpan Perubahan' : 'Save Changes'}</button>
                <span class="small muted" data-msg></span>
              </div>
            </details>
          </div>`,
        )
        .join('');
      list.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const card = btn.closest<HTMLElement>('[data-uid]');
          if (!card) return;
          const id = card.dataset.uid ?? '';
          const act = btn.dataset.act as 'approve' | 'reject' | 'update';
          if (
            act === 'reject' &&
            !confirm(
              isId
                ? 'Hapus akun ini? Mereka tidak akan bisa masuk lagi.'
                : 'Remove this account? Their data stays on the server but they cannot sign in.',
            )
          ) {
            return;
          }
          const val = (f: string) => card.querySelector<HTMLInputElement>(`[data-f="${f}"]`)?.value.trim() ?? '';
          const r = await ctx.syncClient.adminAction(
            act,
            act === 'update'
              ? { id, username: val('username'), displayName: val('displayName'), newPassword: val('newPassword') }
              : { id },
          );
          if (!r.ok) {
            const msg = card.querySelector('[data-msg]');
            if (msg) msg.textContent = r.error ?? (isId ? 'Gagal.' : 'Failed.');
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

    const langVal = (container.querySelector<HTMLSelectElement>('#set-lang')?.value ?? getLang()) as AppLanguage;
    const nextProfile = {
      ...p,
      language: langVal,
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

    setLang(langVal);
    ctx.voiceCoach.setLanguage(langVal);
    await ctx.store.saveProfile(nextProfile);
    ctx.voiceCoach.setEnabled(nextProfile.voiceEnabled);
    applyTheme(nextProfile.theme);
    await ctx.refreshState(true);

    const quickLang = document.querySelector<HTMLButtonElement>('#quick-lang-btn');
    if (quickLang) quickLang.textContent = langVal.toUpperCase();
    const status = container.querySelector('#settings-status');
    if (status) status.textContent = langVal === 'id' ? 'Pengaturan tersimpan.' : 'Settings saved.';
  });

  container.querySelector('#btn-export-json')?.addEventListener('click', async () => {
    const json = await ctx.store.exportAllJson();
    downloadTextFile(`saitama-backup-${ctx.todayISO}.json`, json, 'application/json');
  });

  container.querySelector<HTMLInputElement>('#input-import-json')?.addEventListener('change', async (e) => {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    const status = container.querySelector('#settings-status');
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      await ctx.store.importAllState(parsed);
      await ctx.refreshState(true);
      if (status) status.textContent = isId ? 'Backup berhasil diimpor & disinkron.' : 'Backup imported and synced.';
      renderSettingsView(container, ctx, applyTheme, onRequireAuth);
    } catch {
      if (status) status.textContent = isId ? 'File backup JSON tidak valid.' : 'Invalid JSON backup file.';
    }
  });
}
