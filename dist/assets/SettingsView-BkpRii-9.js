import{B as e,G as t,K as n,W as r,f,p as a}from"./index-CaqIoBGY.js";function o(s,c,l,u){let d=c.profile,i=c.syncClient.getStatus(),p=r()===`id`,m=[`goblet_squat`,`floor_press`,`one_arm_row`,`rdl`,`reverse_lunge`,`overhead_press`,`glute_bridge`],h=i.available?i.signedIn&&i.user?`
        <div class="panel stack-sm">
          <div class="kicker">${p?`Akun`:`Account`}</div>
          <div class="row-between">
            <div>
              <h2 style="margin:0">${a(i.user.displayName)}</h2>
              <div class="small muted">@${a(i.user.username)}${i.lastSyncedISO?` &bull; ${a(i.lastSyncedISO.slice(0,16).replace(`T`,` `))}`:``}</div>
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
        ${i.user.isAdmin?`
        <div class="panel stack-sm">
          <div class="kicker">Admin &bull; AI Food Vision</div>
          <div class="row-between">
            <h2 style="margin:0">${p?`Kamera AI Scanner (Gemini Vision)`:`AI Food Vision (Gemini)`}</h2>
            <span id="ai-vision-badge" class="fm-chip-cyan">${p?`Memeriksa...`:`Checking...`}</span>
          </div>
          <p class="small muted" style="margin:0">${p?`Masukkan Gemini API Key gratis dari Google AI Studio (aistudio.google.com/apikey) agar kamera Live AI Food Scanner dapat mengenali makanan apapun di piring Anda secara nyata. Key disimpan aman di server cPanel di luar public_html.`:`Enter a free Gemini API Key from Google AI Studio (aistudio.google.com/apikey) so the live camera AI Food Scanner recognizes any real dish on your plate. Saved privately outside public_html.`}</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <input id="admin-gemini-key" class="input" type="password" placeholder="AIza..." autocomplete="off" style="flex:1;min-width:180px" />
            <button id="btn-save-ai-key" class="btn btn-primary btn-sm" type="button">${p?`Simpan API Key`:`Save API Key`}</button>
          </div>
          <div id="ai-key-msg" class="small muted"></div>
        </div>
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
    `,g=window.SaitamaAndroid,_=g?`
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
    `:``,v=c.wearable.healthConnect.checkAvailability(),y=c.wearable.liveHeartRate.getSnapshot(),b=v.authorizationState===`authorized`||v.authorizationState===`partial`?p?`Health Connect diizinkan`:`Health Connect authorized`:v.status===`available`?p?`Health Connect siap diatur`:`Health Connect ready`:p?`Health Connect tidak tersedia`:`Health Connect unavailable`,x=y.connectionStatus===`live`&&y.currentBpm!==null?`${y.deviceName||`BLE HR`} • ${y.currentBpm} BPM`:y.connectionStatus===`connected`||y.connectionStatus===`waiting_for_data`?`${y.deviceName||`BLE HR`} • ${p?`Menunggu BPM`:`Waiting for BPM`}`:p?`Live BLE belum terhubung`:`Live BLE not connected`;if(s.innerHTML=`
    <div class="stack">
      ${_}
      ${h}
      ${c.wearable.isFeatureEnabled()?`
    <div class="panel stack-sm">
      <div class="kicker">${p?`Smartwatch & Sensor (Opsional)`:`Smartwatch & Sensors (Optional)`}</div>
      <div class="row-between" style="gap:8px;flex-wrap:wrap">
        <div style="min-width:0">
          <h2 style="margin:0">${p?`Perangkat Terhubung`:`Connected Devices`}</h2>
          <p class="small muted" style="margin:4px 0 0">${p?`Garmin, Huawei, Samsung Galaxy Watch, Amazfit, COROS & sensor detak jantung BLE.`:`Garmin, Huawei, Samsung Galaxy Watch, Amazfit, COROS & BLE heart rate monitors.`}</p>
        </div>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <span class="fm-chip-cyan">${a(b)}</span>
        <span class="fm-chip-cyan">${a(x)}</span>
      </div>
      <div class="row">
        <button id="btn-open-connected-devices" class="btn btn-primary btn-sm cd-touch-btn" type="button">
          ${p?`Kelola Perangkat Terhubung`:`Manage Connected Devices`}
        </button>
      </div>
    </div>
  `:``}

      <div class="panel stack-sm">
        <div class="kicker">${p?`Profil & Tes Awal`:`Profile & Baseline Test`}</div>
        <h1>${p?`Pengaturan`:`Settings`}</h1>
        <p class="small muted">${p?`Tersimpan lokal di perangkat dan otomatis tersinkron ke server saat masuk akun.`:`Saved locally in IndexedDB and synced automatically when signed in to your server.`}</p>

        <h3>${p?`Profil Kesehatan & Nutrisi (Privat per Akun)`:`Health & Nutrition Profile (Private per Account)`}</h3>
        <div class="grid-2">
          <div class="field">
            <label for="set-sex">${p?`Jenis Kelamin (untuk BMR & Body Fat)`:`Sex (for BMR & Body Fat %)`}</label>
            <select id="set-sex" class="select">
              <option value="male" ${(d.sex??`male`)===`male`?`selected`:``}>${p?`Pria`:`Male`}</option>
              <option value="female" ${d.sex===`female`?`selected`:``}>${p?`Wanita`:`Female`}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-age">${p?`Usia (tahun)`:`Age (years)`}</label>
            <input id="set-age" class="input tabular" type="number" min="15" max="85" value="${d.ageYears??25}" />
          </div>
          <div class="field">
            <label for="set-nut-goal">${p?`Tujuan Nutrisi`:`Nutrition Goal`}</label>
            <select id="set-nut-goal" class="select">
              <option value="cut" ${d.nutritionGoal===`cut`?`selected`:``}>${p?`Bakar Lemak / Cutting (-400 kkal)`:`Fat Loss / Cut (-400 kcal)`}</option>
              <option value="maintain" ${(d.nutritionGoal??`maintain`)===`maintain`?`selected`:``}>${p?`Jaga Berat & Bentuk Otot (Recomp)`:`Maintain & Recomp`}</option>
              <option value="lean_bulk" ${d.nutritionGoal===`lean_bulk`?`selected`:``}>${p?`Naik Massa Otot / Lean Bulk (+250 kkal)`:`Lean Bulk (+250 kcal)`}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-activity">${p?`Tingkat Aktivitas Harian`:`Daily Activity Level`}</label>
            <select id="set-activity" class="select">
              <option value="sedentary" ${d.activityLevel===`sedentary`?`selected`:``}>${p?`Banyak Duduk (Kantor)`:`Sedentary (Desk Job)`}</option>
              <option value="light" ${d.activityLevel===`light`?`selected`:``}>${p?`Ringan (1–3× latihan/mg)`:`Light (1–3×/wk)`}</option>
              <option value="moderate" ${(d.activityLevel??`moderate`)===`moderate`?`selected`:``}>${p?`Aktif (4–5× latihan/mg)`:`Moderate (4–5×/wk)`}</option>
              <option value="active" ${d.activityLevel===`active`?`selected`:``}>${p?`Sangat Aktif (6–7×/mg)`:`Very Active (6–7×/wk)`}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-fasting">${p?`Mode Puasa / Intermittent Fasting`:`Fasting / IF Mode`}</label>
            <select id="set-fasting" class="select">
              <option value="none" ${(d.fastingMode??`none`)===`none`?`selected`:``}>${p?`Mati (Makan Normal)`:`Off (Normal Eating)`}</option>
              <option value="if_16_8" ${d.fastingMode===`if_16_8`?`selected`:``}>Intermittent Fasting 16:8</option>
              <option value="ramadan" ${d.fastingMode===`ramadan`?`selected`:``}>${p?`Puasa Ramadan / Sunnah`:`Fasting (Dawn to Dusk)`}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-recovery">${p?`Mode Pemulihan Fleksibel`:`Flexible Recovery Mode`}</label>
            <select id="set-recovery" class="select">
              <option value="normal" ${(d.recoveryMode??`normal`)===`normal`?`selected`:``}>${p?`Normal (Progres Penuh)`:`Normal (Full Progression)`}</option>
              <option value="deload" ${d.recoveryMode===`deload`?`selected`:``}>${p?`Minggu Deload (-30% volume)`:`Deload Week (-30% volume)`}</option>
              <option value="low_impact_cycle" ${d.recoveryMode===`low_impact_cycle`?`selected`:``}>${p?`Low-Impact / Ramah Siklus Haid`:`Low-Impact / Menstrual-Friendly`}</option>
            </select>
          </div>
          <div class="field">
            <label for="set-couple-goal">${p?`Target Latihan Mingguan Berdua`:`Shared Weekly Couple Target`}</label>
            <input id="set-couple-goal" class="input tabular" type="number" min="2" max="14" value="${d.coupleWeeklyGoal??8}" />
          </div>
          <div class="field">
            <label for="set-height">${p?`Tinggi Badan (cm)`:`Height (cm)`}</label>
            <input id="set-height" class="input tabular" type="number" min="100" max="230" value="${d.heightCm}" />
          </div>
        </div>

        <hr class="divider" />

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
            <label for="set-lang">${n(`language_label`)}</label>
            <select id="set-lang" class="select">
              <option value="id" ${(d.language??r())===`id`?`selected`:``}>Bahasa Indonesia (Panduan + Suara AI)</option>
              <option value="en" ${(d.language??r())===`en`?`selected`:``}>English (Guide + AI Voice)</option>
            </select>
          </div>
        </div>

        <div class="row" style="margin-top:4px">
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-voice" type="checkbox" ${d.voiceEnabled?`checked`:``} /> ${p?`Aktifkan panduan suara AI`:`Voice coaching enabled`}</label>
          <label class="small" style="display:flex;align-items:center;gap:6px"><input id="set-guide" type="checkbox" ${d.targetGuideDefault?`checked`:``} /> ${p?`Panduan gerakan aktif otomatis`:`Target form guide on by default`}</label>
        </div>
        <div class="row">
          <button id="btn-test-voice" type="button" class="btn btn-sm btn-pill">${p?`Tes Suara AI Sekarang`:`Test AI Voice Now`}</button>
        </div>

        <hr class="divider" />

        <h3>${p?`Beban Dumbbell Saat Ini (kg per dumbbell)`:`Current Working Dumbbell Weights (kg per dumbbell)`}</h3>
        <div class="grid-2">
          ${m.map(t=>`
              <div class="field">
                <label for="wt-${t}">${a(e[t].name)}</label>
                <input id="wt-${t}" class="input tabular" type="number" step="0.25" min="0" max="${d.maxDumbbellKg}" value="${d.workingWeightsKg[t]??0}" />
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
  `,s.querySelector(`#btn-android-change-url`)?.addEventListener(`click`,()=>{g?.changeServerUrl?.()}),s.querySelector(`#btn-android-reload`)?.addEventListener(`click`,()=>{g?.reloadLatest?.()}),s.querySelector(`#btn-open-connected-devices`)?.addEventListener(`click`,()=>{c.navigate(`devices`)}),s.querySelector(`#btn-test-voice`)?.addEventListener(`click`,()=>{let e=s.querySelector(`#set-lang`)?.value??r();c.voiceCoach.setLanguage(e),c.voiceCoach.setEnabled(!0),c.voiceCoach.speakImmediate(`Voice guide on.`)}),s.querySelector(`#set-theme`)?.addEventListener(`change`,async e=>{let t=e.target.value,n={...c.profile,theme:t};l(t),await c.store.saveProfile(n),await c.refreshState(!0)}),s.querySelector(`#btn-open-auth-screen`)?.addEventListener(`click`,()=>{u?.()}),s.querySelector(`#btn-settings-sync-now`)?.addEventListener(`click`,async()=>{let e=s.querySelector(`#sync-status-msg`);e&&(e.textContent=p?`Menyinkronkan...`:`Syncing...`),await c.syncClient.pullAndMerge(c.store);let t=await c.syncClient.pushNow(c.store);await c.refreshState(!1),e&&(e.textContent=t?p?`Tersinkron!`:`Synced.`:p?`Gagal sinkron.`:`Sync failed.`)}),s.querySelector(`#btn-email-save`)?.addEventListener(`click`,async()=>{let e=(s.querySelector(`#account-email-input`)?.value??``).trim(),t=s.querySelector(`#email-msg`);if(!e||!e.includes(`@`)){t&&(t.textContent=p?`Masukkan alamat email yang valid.`:`Enter a valid email address.`);return}t&&(t.textContent=p?`Menyimpan email...`:`Saving email...`);let n=await c.syncClient.updateEmail(e);t&&(t.textContent=n.ok?p?`Email pemulihan tersimpan!`:`Recovery email saved!`:n.error??(p?`Gagal menyimpan email.`:`Failed to save email.`)),n.ok&&o(s,c,l,u)}),s.querySelector(`#btn-pw-save`)?.addEventListener(`click`,async()=>{let e=s.querySelector(`#pw-old`)?.value??``,t=s.querySelector(`#pw-new`)?.value??``,n=s.querySelector(`#pw-msg`);if(!e||t.length<6){n&&(n.textContent=p?`Sandi baru minimal 6 karakter.`:`New password min 6 chars.`);return}n&&(n.textContent=p?`Menyimpan...`:`Saving...`);let r=await c.syncClient.changePassword(e,t);if(n&&(n.textContent=r.ok?p?`Kata sandi diperbarui.`:`Password updated.`:r.error??(p?`Gagal.`:`Failed.`)),r.ok){let e=s.querySelector(`#pw-old`),t=s.querySelector(`#pw-new`);e&&(e.value=``),t&&(t.value=``)}}),i.signedIn&&i.user?.isAdmin){let e=async()=>{let t=s.querySelector(`#admin-list`);if(!t)return;let n=await c.syncClient.adminListUsers();n?(t.innerHTML=n.map(e=>`
          <div class="panel-alt stack-sm" data-uid="${a(e.id)}">
            <div class="row-between">
              <div>
                <strong>${a(e.displayName)}</strong>
                <span class="small muted">@${a(e.username)}</span>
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
                <input class="input" data-f="displayName" value="${a(e.displayName)}" placeholder="${p?`Nama tampilan`:`Display name`}" />
                <input class="input" data-f="username" value="${a(e.username)}" placeholder="Username" autocapitalize="none" />
                <input class="input" data-f="newPassword" type="password" placeholder="${p?`Sandi baru (kosongkan jika tidak ubah)`:`New password (leave blank to keep)`}" autocomplete="new-password" />
                <button class="btn btn-sm btn-pill" data-act="update">${p?`Simpan Perubahan`:`Save Changes`}</button>
                <span class="small muted" data-msg></span>
              </div>
            </details>
          </div>`).join(``),t.querySelectorAll(`[data-act]`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.closest(`[data-uid]`);if(!n)return;let r=n.dataset.uid??``,f=t.dataset.act;if(f===`reject`&&!confirm(p?`Hapus akun ini? Mereka tidak akan bisa masuk lagi.`:`Remove this account? Their data stays on the server but they cannot sign in.`))return;let a=e=>n.querySelector(`[data-f="${e}"]`)?.value.trim()??``,o=await c.syncClient.adminAction(f,f===`update`?{id:r,username:a(`username`),displayName:a(`displayName`),newPassword:a(`newPassword`)}:{id:r});if(o.ok)await e();else{let e=n.querySelector(`[data-msg]`);e&&(e.textContent=o.error??(p?`Gagal.`:`Failed.`))}})})):t.textContent=p?`Gagal memuat daftar anggota.`:`Unable to load members.`};e();let t=s.querySelector(`#ai-vision-badge`),n=s.querySelector(`#ai-key-msg`);c.syncClient.fetchAiVisionStatus().then(e=>{t&&(t.textContent=e.configured?p?`Aktif (${e.model??`gemini-2.5-flash`})`:`Active (${e.model??`gemini-2.5-flash`})`:p?`Belum Diatur`:`Not Configured`)}),s.querySelector(`#btn-save-ai-key`)?.addEventListener(`click`,async()=>{let e=s.querySelector(`#admin-gemini-key`),r=e?.value.trim()??``;if(!r){n&&(n.textContent=p?`Masukkan Gemini API Key terlebih dahulu.`:`Enter your Gemini API Key first.`);return}n&&(n.textContent=p?`Menyimpan ke server...`:`Saving to server...`);let f=await c.syncClient.adminSaveAiConfig(r,`gemini-2.5-flash`);f.ok?(e&&(e.value=``),t&&(t.textContent=p?`Aktif (gemini-2.5-flash)`:`Active (gemini-2.5-flash)`),n&&(n.textContent=p?`Berhasil! Kamera Live AI Food Scanner kini aktif mengenali makanan nyata.`:`Saved! Live Camera AI Food Scanner is now active.`)):n&&(n.textContent=f.error??(p?`Gagal menyimpan API Key.`:`Failed to save API Key.`))})}s.querySelector(`#btn-settings-signout`)?.addEventListener(`click`,async()=>{let e=c.syncClient.getStatus().user?.id;await c.wearable.resetForUser(e),await c.syncClient.signOut(c.store),await c.refreshState(!1),u?u():o(s,c,l,u)}),s.querySelector(`#btn-save-settings`)?.addEventListener(`click`,async()=>{let e=s.querySelector(`#set-reduced`)?.value??`off`,n=s.querySelector(`#set-theme`)?.value??`system`,f={...d.workingWeightsKg},a=Math.max(2,Number(s.querySelector(`#set-db-max`)?.value??20));for(let e of m){let t=Number(s.querySelector(`#wt-${e}`)?.value??0);f[e]=Math.min(a,Math.max(0,t))}let o=s.querySelector(`#set-lang`)?.value??r(),u=s.querySelector(`#set-sex`)?.value??`male`,i=Math.max(15,Math.min(85,Math.round(Number(s.querySelector(`#set-age`)?.value??25)))),p=s.querySelector(`#set-nut-goal`)?.value??`maintain`,h=s.querySelector(`#set-activity`)?.value??`moderate`,g=s.querySelector(`#set-fasting`)?.value??`none`,_=s.querySelector(`#set-recovery`)?.value??`normal`,v=Math.max(2,Math.min(14,Math.round(Number(s.querySelector(`#set-couple-goal`)?.value??8)))),y={...d,sex:u,ageYears:i,nutritionGoal:p,activityLevel:h,fastingMode:g,recoveryMode:_,coupleWeeklyGoal:v,language:o,heightCm:Number(s.querySelector(`#set-height`)?.value??165),dumbbellIncrementKg:Math.max(.25,Number(s.querySelector(`#set-db-step`)?.value??1.25)),maxDumbbellKg:a,theme:n,voiceEnabled:!!s.querySelector(`#set-voice`)?.checked,debugOverlayDefault:!!s.querySelector(`#set-debug`)?.checked,targetGuideDefault:!!s.querySelector(`#set-guide`)?.checked,reducedMode:{active:e!==`off`,reason:e===`illness`?`illness`:`fasting`},baseline:{completedDateISO:c.todayISO,maxPushups:Math.max(1,Math.round(Number(s.querySelector(`#base-pu`)?.value??12))),maxSquats:Math.max(1,Math.round(Number(s.querySelector(`#base-sq`)?.value??24))),maxSitups:Math.max(1,Math.round(Number(s.querySelector(`#base-su`)?.value??16)))},workingWeightsKg:f};t(o),c.voiceCoach.setLanguage(o),await c.store.saveProfile(y),c.voiceCoach.setEnabled(y.voiceEnabled),l(y.theme),await c.refreshState(!0);let b=document.querySelector(`#quick-lang-btn`);b&&(b.textContent=o.toUpperCase());let x=s.querySelector(`#settings-status`);x&&(x.textContent=o===`id`?`Pengaturan tersimpan.`:`Settings saved.`)}),s.querySelector(`#btn-export-json`)?.addEventListener(`click`,async()=>{let e=await c.store.exportAllJson();f(`saitama-backup-${c.todayISO}.json`,e,`application/json`)}),s.querySelector(`#input-import-json`)?.addEventListener(`change`,async e=>{let t=e.currentTarget.files?.[0],n=s.querySelector(`#settings-status`);if(t)try{let e=JSON.parse(await t.text());await c.store.importAllState(e),await c.refreshState(!0),n&&(n.textContent=p?`Backup berhasil diimpor & disinkron.`:`Backup imported and synced.`),o(s,c,l,u)}catch{n&&(n.textContent=p?`File backup JSON tidak valid.`:`Invalid JSON backup file.`)}})}export{o as renderSettingsView};