import{C as e,S as t,i as n,r,v as i,w as a}from"./index-Di8uH-IM.js";function o(s,c,l,u){let d=c.profile,f=c.syncClient.getStatus(),p=t()===`id`,m=[`goblet_squat`,`floor_press`,`one_arm_row`,`rdl`,`reverse_lunge`,`overhead_press`,`glute_bridge`],h=f.available?f.signedIn&&f.user?`
        <div class="panel stack-sm">
          <div class="kicker">${p?`Akun`:`Account`}</div>
          <div class="row-between">
            <div>
              <h2 style="margin:0">${n(f.user.displayName)}</h2>
              <div class="small muted">@${n(f.user.username)}${f.lastSyncedISO?` &bull; ${n(f.lastSyncedISO.slice(0,16).replace(`T`,` `))}`:``}</div>
            </div>
          </div>
          <div class="row">
            <button id="btn-settings-sync-now" class="btn btn-primary btn-sm">${p?`Sinkron Sekarang`:`Sync Now`}</button>
            <button id="btn-settings-signout" class="btn btn-sm btn-pill">${p?`Keluar`:`Sign Out`}</button>
            <span id="sync-status-msg" class="small muted"></span>
          </div>
          <details>
            <summary class="small">${p?`Ubah kata sandi`:`Change password`}</summary>
            <div class="stack-sm" style="margin-top:8px">
              <input id="pw-old" class="input" type="password" placeholder="${p?`Kata sandi saat ini`:`Current password`}" autocomplete="current-password" />
              <input id="pw-new" class="input" type="password" placeholder="${p?`Kata sandi baru (min 6)`:`New password (min 6)`}" autocomplete="new-password" />
              <button id="btn-pw-save" class="btn btn-sm btn-pill">${p?`Simpan Sandi`:`Save Password`}</button>
              <span id="pw-msg" class="small muted"></span>
            </div>
          </details>
        </div>
        ${f.user.isAdmin?`
        <div class="panel stack-sm">
          <div class="kicker">Admin</div>
          <h2 style="margin:0">${p?`Anggota`:`Members`}</h2>
          <div id="admin-list" class="stack-sm small muted">${p?`Memuat...`:`Loading...`}</div>
        </div>`:``}
      `:`
        <div class="panel stack-sm">
          <div class="kicker">${p?`Akun`:`Account`}</div>
          <h2>${p?`Masuk`:`Sign In`}</h2>
          <div class="row">
            <button id="btn-open-auth-screen" class="btn btn-primary btn-sm">${p?`Masuk / Buat Akun`:`Sign In / Create Account`}</button>
          </div>
        </div>
      `:`
      <div class="panel stack-sm">
        <div class="kicker">${p?`Penyimpanan`:`Storage`}</div>
        <h2>${p?`Lokal di Perangkat`:`Local Only`}</h2>
      </div>
    `,g=window.SaitamaAndroid;if(s.innerHTML=`
    <div class="stack">
      ${g?`
      <div class="panel stack-sm">
        <div class="kicker">Android APK</div>
        <div class="row-between">
          <h2 style="margin:0">${p?`Mode Fokus & Suara Native Aktif`:`Focus Mode & Native Voice Active`}</h2>
        </div>
        <div class="row">
          <button id="btn-android-reload" class="btn btn-sm btn-pill btn-primary">${p?`Muat Versi Terbaru`:`Force Refresh App`}</button>
          <button id="btn-android-change-url" class="btn btn-sm btn-pill">${p?`Ganti URL Server`:`Change Server URL`}</button>
        </div>
      </div>
    `:``}
      ${h}

      <div class="panel stack-sm">
        <div class="kicker">${p?`Profil & Tes Awal`:`Profile & Baseline Test`}</div>
        <h1>${p?`Pengaturan`:`Settings`}</h1>
        <p class="small muted">${p?`Tersimpan lokal di perangkat dan otomatis tersinkron ke server saat masuk akun.`:`Saved locally in IndexedDB and synced automatically when signed in to your server.`}</p>

        <h3>${p?`Tes Dasar (Baseline)`:`Baseline Test (sets Week 1 finisher to half of max)`}</h3>
        <div class="grid-2">
          <div class="field">
            <label for="base-pu">${p?`Maksimal push-up tanpa henti`:`Max unbroken push-ups`}</label>
            <input id="base-pu" class="input tabular" type="number" min="1" max="150" value="${d.baseline?.maxPushups??12}" />
          </div>
          <div class="field">
            <label for="base-sq">${p?`Maksimal squat tanpa henti`:`Max unbroken squats`}</label>
            <input id="base-sq" class="input tabular" type="number" min="1" max="200" value="${d.baseline?.maxSquats??24}" />
          </div>
          <div class="field">
            <label for="base-su">${p?`Maksimal sit-up tanpa henti`:`Max unbroken sit-ups`}</label>
            <input id="base-su" class="input tabular" type="number" min="1" max="150" value="${d.baseline?.maxSitups??16}" />
          </div>
          <div class="field">
            <label for="set-height">${p?`Tinggi Badan (cm)`:`Height (cm)`}</label>
            <input id="set-height" class="input tabular" type="number" min="100" max="230" value="${d.heightCm}" />
          </div>
        </div>

        <hr class="divider" />

        <h3>${p?`Dumbbell, Tampilan & Suara AI`:`Dumbbells, Appearance & AI Voice`}</h3>
        <div class="grid-2">
          <div class="field">
            <label for="set-db-step">${p?`Kenaikan beban terkecil per dumbbell (kg)`:`Smallest jump per dumbbell (kg)`}</label>
            <input id="set-db-step" class="input tabular" type="number" step="0.25" min="0.25" max="10" value="${d.dumbbellIncrementKg}" />
          </div>
          <div class="field">
            <label for="set-db-max">${p?`Beban maks per dumbbell (kg)`:`Max weight per dumbbell (kg)`}</label>
            <input id="set-db-max" class="input tabular" type="number" step="0.5" min="2" max="60" value="${d.maxDumbbellKg}" />
          </div>
          <div class="field">
            <label for="set-reduced">${p?`Mode Ringan (puasa / pemulihan)`:`Reduced Mode (fasting or illness)`}</label>
            <select id="set-reduced" class="select">
              <option value="off" ${d.reducedMode.active?``:`selected`}>${p?`Mati (progres normal)`:`Off (normal progression)`}</option>
              <option value="fasting" ${d.reducedMode.active&&d.reducedMode.reason===`fasting`?`selected`:``}>${p?`Aktif — Puasa (-50% beban/lari ringan)`:`Active — Fasting Week (-50% finisher, easy runs)`}</option>
              <option value="illness" ${d.reducedMode.active&&d.reducedMode.reason===`illness`?`selected`:``}>${p?`Aktif — Pemulihan / Sakit`:`Active — Illness / Recovery`}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-theme">${p?`Tema Tampilan`:`Appearance`}</label>
            <select id="set-theme" class="select">
              <option value="system" ${d.theme===`system`?`selected`:``}>${p?`Ikuti sistem HP`:`System default`}</option>
              <option value="light" ${d.theme===`light`?`selected`:``}>${p?`Mode Terang (Light)`:`Light mode`}</option>
              <option value="dark" ${d.theme===`dark`?`selected`:``}>${p?`Mode Gelap (Dark)`:`Dark mode`}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-lang">${a(`language_label`)}</label>
            <select id="set-lang" class="select">
              <option value="id" ${(d.language??t())===`id`?`selected`:``}>Bahasa Indonesia (Panduan + Suara AI)</option>
              <option value="en" ${(d.language??t())===`en`?`selected`:``}>English (Guide + AI Voice)</option>
            </select>
          </div>
        </div>

        <div class="row" style="margin-top:4px">
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-voice" type="checkbox" ${d.voiceEnabled?`checked`:``} /> ${p?`Aktifkan panduan suara AI`:`Voice coaching enabled`}</label>
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-debug" type="checkbox" ${d.debugOverlayDefault?`checked`:``} /> ${p?`Overlay debug aktif otomatis`:`Debug overlay on by default`}</label>
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-guide" type="checkbox" ${d.targetGuideDefault?`checked`:``} /> ${p?`Panduan pose aktif otomatis`:`Target form guide on by default`}</label>
        </div>
        <div class="row">
          <button id="btn-test-voice" type="button" class="btn btn-sm btn-pill">${p?`Tes Suara AI Sekarang`:`Test AI Voice Now`}</button>
        </div>

        <hr class="divider" />

        <h3>${p?`Beban Dumbbell Saat Ini (kg per dumbbell)`:`Current Working Dumbbell Weights (kg per dumbbell)`}</h3>
        <div class="grid-2">
          ${m.map(e=>`
              <div class="field">
                <label for="wt-${e}">${n(i[e].name)}</label>
                <input id="wt-${e}" class="input tabular" type="number" step="0.25" min="0" max="${d.maxDumbbellKg}" value="${d.workingWeightsKg[e]??0}" />
              </div>`).join(``)}
        </div>

        <div class="row" style="margin-top:8px">
          <button id="btn-save-settings" class="btn btn-primary">${p?`Simpan Pengaturan`:`Save Settings`}</button>
          <button id="btn-export-json" class="btn">${p?`Ekspor Backup (JSON)`:`Export Backup (JSON)`}</button>
          <label class="btn" style="cursor:pointer">
            ${p?`Impor Backup (JSON)`:`Import Backup (JSON)`}
            <input id="input-import-json" type="file" accept=".json,application/json" style="display:none" />
          </label>
          <span id="settings-status" class="small muted"></span>
        </div>
      </div>
    </div>
  `,s.querySelector(`#btn-android-change-url`)?.addEventListener(`click`,()=>{g?.changeServerUrl?.()}),s.querySelector(`#btn-android-reload`)?.addEventListener(`click`,()=>{g?.reloadLatest?.()}),s.querySelector(`#btn-test-voice`)?.addEventListener(`click`,()=>{let e=s.querySelector(`#set-lang`)?.value??t();c.voiceCoach.setLanguage(e),c.voiceCoach.setEnabled(!0),c.voiceCoach.speakImmediate(`Voice guide on.`)}),s.querySelector(`#btn-open-auth-screen`)?.addEventListener(`click`,()=>{u?.()}),s.querySelector(`#btn-settings-sync-now`)?.addEventListener(`click`,async()=>{let e=s.querySelector(`#sync-status-msg`);e&&(e.textContent=p?`Menyinkronkan...`:`Syncing...`),await c.syncClient.pullAndMerge(c.store);let t=await c.syncClient.pushNow(c.store);await c.refreshState(!1),e&&(e.textContent=t?p?`Tersinkron!`:`Synced.`:p?`Gagal sinkron.`:`Sync failed.`)}),s.querySelector(`#btn-pw-save`)?.addEventListener(`click`,async()=>{let e=s.querySelector(`#pw-old`)?.value??``,t=s.querySelector(`#pw-new`)?.value??``,n=s.querySelector(`#pw-msg`);if(!e||t.length<6){n&&(n.textContent=p?`Sandi baru minimal 6 karakter.`:`New password min 6 chars.`);return}n&&(n.textContent=p?`Menyimpan...`:`Saving...`);let r=await c.syncClient.changePassword(e,t);if(n&&(n.textContent=r.ok?p?`Kata sandi diperbarui.`:`Password updated.`:r.error??(p?`Gagal.`:`Failed.`)),r.ok){let e=s.querySelector(`#pw-old`),t=s.querySelector(`#pw-new`);e&&(e.value=``),t&&(t.value=``)}}),f.signedIn&&f.user?.isAdmin){let e=async()=>{let t=s.querySelector(`#admin-list`);if(!t)return;let r=await c.syncClient.adminListUsers();r?(t.innerHTML=r.map(e=>`
          <div class="panel-alt stack-sm" data-uid="${n(e.id)}">
            <div class="row-between">
              <div>
                <strong>${n(e.displayName)}</strong>
                <span class="small muted">@${n(e.username)}</span>
              </div>
              <span class="small">${e.pending?p?`Menunggu`:`Pending`:e.isAdmin?`Admin`:p?`Aktif`:`Active`}</span>
            </div>
            <div class="row">
              ${e.pending?`<button class="btn btn-primary btn-sm" data-act="approve">${p?`Setujui`:`Approve`}</button>`:``}
              ${e.isAdmin?``:`<button class="btn btn-sm" data-act="reject">${e.pending?p?`Tolak`:`Reject`:p?`Hapus`:`Remove`}</button>`}
            </div>
            <details>
              <summary class="small">${p?`Ubah nama / reset sandi`:`Edit / Reset password`}</summary>
              <div class="stack-sm" style="margin-top:8px">
                <input class="input" data-f="displayName" value="${n(e.displayName)}" placeholder="${p?`Nama tampilan`:`Display name`}" />
                <input class="input" data-f="username" value="${n(e.username)}" placeholder="Username" autocapitalize="none" />
                <input class="input" data-f="newPassword" type="password" placeholder="${p?`Sandi baru (kosongkan jika tidak ubah)`:`New password (leave blank to keep)`}" autocomplete="new-password" />
                <button class="btn btn-sm btn-pill" data-act="update">${p?`Simpan Perubahan`:`Save Changes`}</button>
                <span class="small muted" data-msg></span>
              </div>
            </details>
          </div>`).join(``),t.querySelectorAll(`[data-act]`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.closest(`[data-uid]`);if(!n)return;let r=n.dataset.uid??``,i=t.dataset.act;if(i===`reject`&&!confirm(p?`Hapus akun ini? Mereka tidak akan bisa masuk lagi.`:`Remove this account? Their data stays on the server but they cannot sign in.`))return;let a=e=>n.querySelector(`[data-f="${e}"]`)?.value.trim()??``,o=await c.syncClient.adminAction(i,i===`update`?{id:r,username:a(`username`),displayName:a(`displayName`),newPassword:a(`newPassword`)}:{id:r});if(o.ok)await e();else{let e=n.querySelector(`[data-msg]`);e&&(e.textContent=o.error??(p?`Gagal.`:`Failed.`))}})})):t.textContent=p?`Gagal memuat daftar anggota.`:`Unable to load members.`};e()}s.querySelector(`#btn-settings-signout`)?.addEventListener(`click`,async()=>{await c.syncClient.signOut(c.store),await c.refreshState(!1),u?u():o(s,c,l,u)}),s.querySelector(`#btn-save-settings`)?.addEventListener(`click`,async()=>{let n=s.querySelector(`#set-reduced`)?.value??`off`,r=s.querySelector(`#set-theme`)?.value??`system`,i={...d.workingWeightsKg},a=Math.max(2,Number(s.querySelector(`#set-db-max`)?.value??20));for(let e of m){let t=Number(s.querySelector(`#wt-${e}`)?.value??0);i[e]=Math.min(a,Math.max(0,t))}let o=s.querySelector(`#set-lang`)?.value??t(),u={...d,language:o,heightCm:Number(s.querySelector(`#set-height`)?.value??165),dumbbellIncrementKg:Math.max(.25,Number(s.querySelector(`#set-db-step`)?.value??1.25)),maxDumbbellKg:a,theme:r,voiceEnabled:!!s.querySelector(`#set-voice`)?.checked,debugOverlayDefault:!!s.querySelector(`#set-debug`)?.checked,targetGuideDefault:!!s.querySelector(`#set-guide`)?.checked,reducedMode:{active:n!==`off`,reason:n===`illness`?`illness`:`fasting`},baseline:{completedDateISO:c.todayISO,maxPushups:Math.max(1,Math.round(Number(s.querySelector(`#base-pu`)?.value??12))),maxSquats:Math.max(1,Math.round(Number(s.querySelector(`#base-sq`)?.value??24))),maxSitups:Math.max(1,Math.round(Number(s.querySelector(`#base-su`)?.value??16)))},workingWeightsKg:i};e(o),c.voiceCoach.setLanguage(o),await c.store.saveProfile(u),c.voiceCoach.setEnabled(u.voiceEnabled),l(u.theme),await c.refreshState(!0);let f=document.querySelector(`#quick-lang-btn`);f&&(f.textContent=o.toUpperCase());let p=s.querySelector(`#settings-status`);p&&(p.textContent=o===`id`?`Pengaturan tersimpan.`:`Settings saved.`)}),s.querySelector(`#btn-export-json`)?.addEventListener(`click`,async()=>{let e=await c.store.exportAllJson();r(`saitama-backup-${c.todayISO}.json`,e,`application/json`)}),s.querySelector(`#input-import-json`)?.addEventListener(`change`,async e=>{let t=e.currentTarget.files?.[0],n=s.querySelector(`#settings-status`);if(t)try{let e=JSON.parse(await t.text());await c.store.importAllState(e),await c.refreshState(!0),n&&(n.textContent=p?`Backup berhasil diimpor & disinkron.`:`Backup imported and synced.`),o(s,c,l,u)}catch{n&&(n.textContent=p?`File backup JSON tidak valid.`:`Invalid JSON backup file.`)}})}export{o as renderSettingsView};