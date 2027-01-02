import{O as e,W as t,a as n,i as r,k as i,n as a,p as o,r as s}from"./index-CaqIoBGY.js";function c(e,t,n=!1){return{id:e,label:function(e,t){switch(e){case`retry`:return t?`Coba Lagi`:`Try Again`;case`open_settings`:return t?`Buka Pengaturan`:`Open Settings`;case`view_guide`:return t?`Lihat Panduan`:`View Guide`;case`reconnect`:return t?`Hubungkan Ulang`:`Reconnect`;case`sync_now`:return t?`Sinkronkan Sekarang`:`Sync Now`;case`choose_other_device`:return t?`Pilih Perangkat Lain`:`Choose Another Device`}}(e,t),primary:n}}function l(e,t=`id`){let n=t===`id`;switch(e){case`bluetooth_disabled`:return{id:e,title:n?`Bluetooth belum aktif`:`Bluetooth is turned off`,description:n?`Aktifkan Bluetooth pada ponsel Anda untuk memindai smartwatch atau sensor detak jantung BLE.`:`Turn on Bluetooth on your phone to scan for smartwatches or BLE heart rate monitors.`,actions:[c(`open_settings`,n,!0),c(`retry`,n)]};case`ble_permission_denied`:return{id:e,title:n?`Izin perangkat sekitar ditolak`:`Nearby devices permission denied`,description:n?`Coach Saitama memerlukan izin Perangkat Sekitar (Bluetooth) untuk menemukan sensor detak jantung. Tidak digunakan untuk melacak lokasi.`:`Coach Saitama needs Nearby Devices (Bluetooth) permission to find heart rate sensors. It is never used for location tracking.`,actions:[c(`open_settings`,n,!0),c(`retry`,n)]};case`device_not_found`:return{id:e,title:n?`Perangkat tidak ditemukan`:`Device not found`,description:n?`Pastikan fitur Broadcast Heart Rate aktif pada jam tangan atau elektroda chest strap sudah terpasang dengan baik, lalu coba pindai ulang.`:`Ensure Broadcast Heart Rate is active on your watch or your chest strap is awake, then scan again.`,actions:[c(`retry`,n,!0),c(`view_guide`,n),c(`choose_other_device`,n)]};case`broadcast_unsupported`:return{id:e,title:n?`Smartwatch tidak mendukung broadcast`:`Smartwatch does not support HR broadcast`,description:n?`Model jam atau firmware ini tidak menyiarkan BLE Heart Rate Service (0x180D). Anda tetap dapat menyinkronkan riwayat kesehatan atau memakai chest strap BLE.`:`This watch model or firmware does not advertise standard BLE Heart Rate Service (0x180D). You can still sync health history or use an external BLE chest strap.`,actions:[c(`choose_other_device`,n,!0),c(`sync_now`,n),c(`view_guide`,n)]};case`health_connect_unavailable`:return{id:e,title:n?`Health Connect belum tersedia`:`Health Connect is unavailable`,description:n?`Android Health Connect belum terpasang, perlu diperbarui, atau perangkat tidak mendukungnya. Semua fitur latihan Coach Saitama tetap berfungsi normal tanpa jam.`:`Android Health Connect is not installed, needs an update, or is unsupported on this device. All Coach Saitama workout features remain fully usable.`,actions:[c(`open_settings`,n,!0),c(`view_guide`,n)]};case`health_permission_denied`:return{id:e,title:n?`Izin kesehatan belum diberikan`:`Health permissions not granted`,description:n?`Berikan izin baca pada kategori kesehatan yang ingin Anda sinkronkan melalui Android Health Connect.`:`Grant read permissions for the health categories you want to sync in Android Health Connect.`,actions:[c(`open_settings`,n,!0),c(`retry`,n)]};case`data_not_synced`:return{id:e,title:n?`Data belum disinkronkan`:`Data has not been synced yet`,description:n?`Buka aplikasi pendamping jam Anda (Garmin Connect, Samsung Health, Zepp, COROS, atau Huawei Health), lakukan sinkronisasi, lalu tekan Sinkronkan Sekarang.`:`Open your watch companion app, sync your watch first, then tap Sync Now here.`,actions:[c(`sync_now`,n,!0),c(`view_guide`,n)]};case`companion_not_configured`:return{id:e,title:n?`Aplikasi pendamping belum dikonfigurasi`:`Companion app not configured`,description:n?`Aktifkan berbagi data ke Health Connect di dalam pengaturan aplikasi pendamping smartwatch Anda terlebih dahulu.`:`Enable sharing to Health Connect inside your smartwatch companion app settings first.`,actions:[c(`view_guide`,n,!0),c(`open_settings`,n)]};case`connection_lost`:return{id:e,title:n?`Koneksi terputus`:`Connection lost`,description:n?`Sinyal Bluetooth perangkat terputus. Pastikan jam berada dekat dengan ponsel dan mode broadcast tetap menyala.`:`Bluetooth link to your device was lost. Keep your watch nearby with broadcast mode enabled.`,actions:[c(`reconnect`,n,!0),c(`choose_other_device`,n)]};case`source_unavailable`:return{id:e,title:n?`Sumber data tidak tersedia`:`Data source unavailable`,description:n?`Izin Health Connect sudah aktif, tetapi belum ada catatan terverifikasi dari aplikasi pendamping merek ini.`:`Health Connect is authorized, but no verified records from this brand companion app were detected yet.`,actions:[c(`sync_now`,n,!0),c(`view_guide`,n),c(`choose_other_device`,n)]};case`device_busy`:return{id:e,title:n?`Perangkat sedang digunakan aplikasi lain`:`Device is busy with another app`,description:n?`Beberapa smartwatch membatasi koneksi Bluetooth bersamaan. Tutup aplikasi latihan lain yang sedang memakai sensor HR lalu coba lagi.`:`Some watches limit simultaneous Bluetooth connections. Close other fitness apps connected to the HR sensor and try again.`,actions:[c(`retry`,n,!0),c(`view_guide`,n),c(`choose_other_device`,n)]};case`vendor_approval_required`:return{id:e,title:n?`Vendor integration memerlukan persetujuan`:`Vendor integration requires approval`,description:n?`Integrasi resmi Huawei Health Kit memerlukan persetujuan akun Huawei Developer & AppGallery Connect. Anda tetap dapat memakai BLE HR Data Broadcasts.`:`Official Huawei Health Kit history integration requires Huawei Developer approval & AppGallery Connect setup. Live BLE HR Data Broadcasts remain available on compatible models.`,actions:[c(`view_guide`,n,!0),c(`choose_other_device`,n)]};case`sync_failed`:return{id:e,title:n?`Sinkronisasi gagal`:`Synchronization failed`,description:n?`Pembacaan data kesehatan gagal atau habis waktu. Data tidak diganti dengan angka palsu — silakan coba sinkronisasi ulang.`:`Health data sync failed or timed out. No placeholder data was inserted — please try syncing again.`,actions:[c(`sync_now`,n,!0),c(`open_settings`,n)]};case`no_new_data`:return{id:e,title:n?`Tidak ada data baru`:`No new data found`,description:n?`Sinkronisasi berhasil dijalankan, namun belum ada catatan baru dari smartwatch pada rentang waktu ini.`:`Sync completed cleanly, but no new records were found from your smartwatch in this period.`,actions:[c(`sync_now`,n,!0),c(`view_guide`,n)]}}}function u(e){switch(e){case`BLE_DISABLED`:return`bluetooth_disabled`;case`BLE_PERMISSION_DENIED`:return`ble_permission_denied`;case`BLE_DEVICE_NOT_FOUND`:case`BLE_SCAN_CANCELLED`:return`device_not_found`;case`BLE_HEART_RATE_SERVICE_MISSING`:case`BLE_CHARACTERISTIC_UNSUPPORTED`:case`WEAR_OS_COMPANION_REQUIRED`:return`broadcast_unsupported`;case`HEALTH_CONNECT_UNAVAILABLE`:case`UNSUPPORTED_PLATFORM`:return`health_connect_unavailable`;case`HEALTH_CONNECT_PERMISSION_DENIED`:return`health_permission_denied`;case`HEALTH_SOURCE_NOT_DETECTED`:return`source_unavailable`;case`BLE_DISCONNECTED`:case`BLE_CONNECTION_TIMEOUT`:case`BLE_FIRST_MEASUREMENT_TIMEOUT`:return`connection_lost`;case`BLE_CONNECTION_FAILED`:return`device_busy`;case`VENDOR_SDK_NOT_CONFIGURED`:return`vendor_approval_required`;default:return`sync_failed`}}var d=[{brand:`garmin`,titleId:`Garmin`,titleEn:`Garmin`,subtitleId:`Garmin Connect (Android 14+) • BLE Broadcast HR`,subtitleEn:`Garmin Connect (Android 14+) • BLE Broadcast HR`,iconName:`target`},{brand:`huawei`,titleId:`Huawei`,titleEn:`Huawei`,subtitleId:`HR Data Broadcasts (BLE) • Huawei Health`,subtitleEn:`HR Data Broadcasts (BLE) • Huawei Health`,iconName:`heartPulse`},{brand:`samsung`,titleId:`Samsung Galaxy Watch`,titleEn:`Samsung Galaxy Watch`,subtitleId:`Samsung Health → Health Connect`,subtitleEn:`Samsung Health → Health Connect`,iconName:`activity`},{brand:`amazfit`,titleId:`Amazfit`,titleEn:`Amazfit`,subtitleId:`Zepp → Health Connect • BLE HR Sharing`,subtitleEn:`Zepp → Health Connect • BLE HR Sharing`,iconName:`bolt`},{brand:`coros`,titleId:`COROS`,titleEn:`COROS`,subtitleId:`COROS App → Health Connect • Broadcast HR`,subtitleEn:`COROS App → Health Connect • Broadcast HR`,iconName:`shield`},{brand:`generic`,titleId:`Other Bluetooth Heart Rate Monitor`,titleEn:`Other Bluetooth Heart Rate Monitor`,subtitleId:`Chest strap / armband BLE standar (0x180D)`,subtitleEn:`Standard BLE chest strap / armband (0x180D)`,iconName:`sliders`}],f=[{id:`steps`,metricKey:`steps`,featureGroup:`activity`,labelId:`Langkah (Steps)`,labelEn:`Steps`},{id:`heart_rate`,metricKey:`heartRateHistory`,featureGroup:`heart_rate`,labelId:`Detak Jantung (Heart Rate)`,labelEn:`Heart Rate`},{id:`sleep`,metricKey:`sleep`,featureGroup:`sleep`,labelId:`Tidur (Sleep)`,labelEn:`Sleep`},{id:`calories`,metricKey:`activeCalories`,featureGroup:`activity`,labelId:`Kalori (Calories)`,labelEn:`Calories`},{id:`distance`,metricKey:`distance`,featureGroup:`activity`,labelId:`Jarak (Distance)`,labelEn:`Distance`},{id:`weight`,metricKey:`weight`,featureGroup:`body`,labelId:`Berat Badan (Weight)`,labelEn:`Weight`},{id:`body_fat`,metricKey:`bodyFat`,featureGroup:`body`,labelId:`Lemak Tubuh (Body Fat)`,labelEn:`Body Fat`},{id:`hrv`,metricKey:`hrv`,featureGroup:`recovery`,labelId:`HRV (jika tersedia)`,labelEn:`HRV (if available)`,optionalNote:!0},{id:`spo2`,metricKey:`oxygenSaturation`,featureGroup:`oxygen`,labelId:`SpO2 (jika tersedia)`,labelEn:`SpO2 (if available)`,optionalNote:!0}],p=class{container=null;ctx=null;screen=`home`;selectedBrand=`garmin`;wizardStep=1;wizardMode=`health_connect`;wizardState=null;wizardVerified=!1;wizardVerifySummary=``;busyAction=null;busyTimeout=null;activeErrorId=null;statusNotice=``;showDisconnectConfirm=!1;showDeleteLocalDataConfirm=!1;scannedDevices=[];fallbackScanEnabled=!1;unsubLive=null;unsubScan=null;ageTicker=null;render(e,t,n=`home`){this.cleanupSubscriptions(),this.container=e,this.ctx=t,this.screen=n,this.activeErrorId=null,this.showDisconnectConfirm=!1,this.showDeleteLocalDataConfirm=!1,this.unsubLive=t.wearable.liveHeartRate.subscribe(e=>{this.screen===`live_hr`?this.patchLiveHeartRateElements(e):this.screen===`wizard`&&this.wizardStep===6&&e.isLiveIndicatorVisible&&(this.wizardVerified=!0,this.wizardVerifySummary=`${e.deviceName??`BLE HRM`} • ${e.currentBpm} BPM`,this.paint())}),this.unsubScan=t.wearable.bluetooth.onScanDevicesChanged(e=>{this.scannedDevices=e,this.screen===`wizard`&&this.wizardStep===5&&this.paint()}),this.ageTicker=window.setInterval(()=>{this.screen===`live_hr`&&this.ctx&&this.patchLiveHeartRateElements(this.ctx.wearable.liveHeartRate.getSnapshot())},1e3),this.paint()}dispose(){this.cleanupSubscriptions(),this.clearBusy(),this.container=null,this.ctx=null}cleanupSubscriptions(){this.unsubLive?.(),this.unsubLive=null,this.unsubScan?.(),this.unsubScan=null,this.ageTicker!==null&&(window.clearInterval(this.ageTicker),this.ageTicker=null)}getCurrentUserId(){let e=this.ctx?.syncClient.getStatus().user;return e?.id||e?.username||`local_user`}setBusy(e){this.clearBusy(),this.busyAction=e,this.busyTimeout=window.setTimeout(()=>{this.busyAction&&(this.busyAction=null,this.activeErrorId=`sync_failed`,this.paint())},15e3),this.paint()}clearBusy(){this.busyAction=null,this.busyTimeout!==null&&(window.clearTimeout(this.busyTimeout),this.busyTimeout=null)}renderErrorBanner(e){if(!this.activeErrorId)return``;let t=l(this.activeErrorId,e?`id`:`en`),r=t.actions.map(e=>`<button type="button" class="btn btn-sm btn-pill ${e.primary?`btn-primary`:``} cd-touch-btn" data-err-action="${e.id}">${o(e.label)}</button>`).join(``);return`
      <div class="panel stack-sm cd-error-card" role="alert" data-error-id="${t.id}">
        <div class="row-between" style="gap:8px">
          <div class="row" style="gap:8px;align-items:center">
            <span class="cd-warn-ico">${n(`alert`,18)}</span>
            <strong style="font-size:15px">${o(t.title)}</strong>
          </div>
          <button type="button" class="btn btn-sm btn-pill" data-action="dismiss-error" aria-label="${e?`Tutup`:`Dismiss`}">&times;</button>
        </div>
        <p class="small muted" style="margin:0">${o(t.description)}</p>
        <div class="row cd-action-wrap">${r}</div>
      </div>
    `}renderDisconnectDialog(e){return this.showDisconnectConfirm?`
      <div class="cd-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cd-disc-title">
        <div class="panel stack-sm cd-modal-card">
          <div class="kicker">${e?`Konfirmasi`:`Confirmation`}</div>
          <h2 id="cd-disc-title" style="margin:0">${e?`Putuskan koneksi perangkat?`:`Disconnect device?`}</h2>
          <p class="small muted" style="margin:0">${e?`Koneksi Bluetooth Live Heart Rate akan dihentikan dan auto-reconnect dibatalkan. Riwayat latihan yang sudah tersimpan tidak akan dihapus.`:`Live Bluetooth Heart Rate will stop and auto-reconnect will be disabled. Saved workout history will remain intact.`}</p>
          <div class="row cd-action-wrap">
            <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="cancel-disconnect">${e?`Batal`:`Cancel`}</button>
            <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="confirm-disconnect">${e?`Ya, Putuskan`:`Yes, Disconnect`}</button>
          </div>
        </div>
      </div>
    `:``}renderDeleteLocalDataDialog(e){return this.showDeleteLocalDataConfirm?`
      <div class="cd-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cd-del-title">
        <div class="panel stack-sm cd-modal-card">
          <div class="kicker">${e?`Konfirmasi Privasi`:`Privacy Confirmation`}</div>
          <h2 id="cd-del-title" style="margin:0">${e?`Hapus data kesehatan impor lokal?`:`Delete locally stored imported health data?`}</h2>
          <p class="small muted" style="margin:0">${e?`Tindakan ini hanya menghapus salinan cache data kesehatan impor di Coach Saitama untuk akun ini. Data asli Anda di Android Health Connect dan aplikasi smartwatch (Garmin, Huawei, Samsung, Zepp, COROS) TIDAK akan dihapus.`:`This only removes Coach Saitama local cached health imports for this account. Your original data in Android Health Connect and companion watch apps will NOT be deleted.`}</p>
          <div class="row cd-action-wrap">
            <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="cancel-delete-local">${e?`Batal`:`Cancel`}</button>
            <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="confirm-delete-local">${e?`Ya, Hapus Data Lokal`:`Yes, Delete Local Data`}</button>
          </div>
        </div>
      </div>
    `:``}paint(){if(!this.container||!this.ctx)return;let e=t()===`id`,n=this.screen===`wizard`?this.renderWizardScreen(e):this.screen===`live_hr`?this.renderLiveHrScreen(e):this.screen===`permissions`?this.renderPermissionsScreen(e):this.renderHomeScreen(e);this.container.innerHTML=`
      <div class="stack cd-root">
        ${this.renderErrorBanner(e)}
        ${this.statusNotice?`<div class="panel small cd-notice" role="status">${o(this.statusNotice)}</div>`:``}
        ${n}
        ${this.renderDisconnectDialog(e)}
        ${this.renderDeleteLocalDataDialog(e)}
      </div>
    `,this.bindEvents(e)}renderHomeScreen(e){let t=this.ctx,r=t.wearable.healthConnect.checkAvailability(),a=t.wearable.healthSync.getDiagnostics(),s=t.wearable.liveHeartRate.getSnapshot(),c=t.wearable.bluetooth.getConnectionStatus(),l=i.classifyAll(a.detectedSources),u=r.authorizationState===`authorized`?e?`Diizinkan`:`Authorized`:r.authorizationState===`partial`?e?`Sebagian Diizinkan`:`Partially Authorized`:r.status===`install_required`?e?`Perlu Instal Health Connect`:`Install Health Connect`:r.status===`update_required`?e?`Perlu Update`:`Update Required`:r.available?e?`Belum Diizinkan`:`Not Authorized`:e?`Tidak Tersedia`:`Unavailable`,f=s.isLiveIndicatorVisible?`LIVE`:c===`connected`||c===`waiting_for_data`?e?`Menunggu Data`:`Waiting for Data`:c===`reconnecting`?e?`Menghubungkan Ulang...`:`Reconnecting...`:c===`connection_lost`?e?`Sinyal Terputus`:`Signal Lost`:e?`Tidak Terhubung`:`Disconnected`,p=a.lastSuccessfulSyncAt?a.lastSuccessfulSyncAt.slice(0,16).replace(`T`,` `):e?`Belum pernah disinkronkan`:`Never synced yet`,m=d.map(t=>`
        <button type="button" class="cd-brand-row cd-touch-btn" data-select-brand="${t.brand}">
          <span class="cd-brand-ico">${n(t.iconName,18)}</span>
          <span class="cd-brand-text">
            <strong>${o(e?t.titleId:t.titleEn)}</strong>
            <span class="small muted">${o(e?t.subtitleId:t.subtitleEn)}</span>
          </span>
          <span class="cd-brand-arrow">${n(`arrowRight`,16)}</span>
        </button>
      `).join(``),h=function(e){if(!(e.isDevMode??!1))return``;let{availability:t,syncState:n}=e,r=i.classifyAll(n.detectedSources),a=Object.entries(t.permissionsByMetric).map(([e,t])=>`<tr><td><code>${o(e)}</code></td><td>${o(t)}</td><td>${o(String(n.recordCountsByMetric[e]??0))}</td></tr>`).join(``),s=r.length>0?r.map(e=>`<li><strong>${o(e.displayName)}</strong> (<code>${o(e.packageName)}</code>) &bull; ${o(e.category)}</li>`).join(``):`<li class="muted">No detected Health Connect sources yet.</li>`;return`
    <section class="panel stack-sm" data-dev-diagnostics="health-connect">
      <div class="row-between">
        <div class="kicker">DEV DIAGNOSTICS &bull; HEALTH CONNECT</div>
        ${t.requiresPhysicalDevice?`<span class="fm-chip-cyan">REQUIRES PHYSICAL DEVICE</span>`:`<span class="fm-chip-cyan">${o(t.status)}</span>`}
      </div>
      <div class="small muted">
        Android SDK: <strong>${o(String(t.androidSdkInt??`N/A`))}</strong> &bull;
        Google Services: <strong>${o(String(t.googleServicesAvailable??`N/A`))}</strong> &bull;
        Auth: <strong>${o(t.authorizationState)}</strong> &bull;
        Freshness: <strong>${o(n.dataFreshness)}</strong>
      </div>
      <div class="small muted">
        Garmin Note: ${o(t.garminNoticeId)} (Supported on this device: <strong>${t.garminHealthConnectSupported?`Yes`:`No`}</strong>)
      </div>
      <div class="small muted">
        Last Successful Sync: <strong>${o(n.lastSuccessfulSyncAt??`Never`)}</strong> &bull;
        Last Failed Sync: <strong>${o(n.lastFailedSyncAt??`None`)}</strong> &bull;
        Sanitized Error: <code>${o(n.lastSanitizedErrorCode??`NONE`)}</code>
      </div>
      <div>
        <div class="small" style="font-weight:600;margin-bottom:4px">Detected Source Applications</div>
        <ul class="small" style="margin:0;padding-left:18px">${s}</ul>
      </div>
      <div style="overflow-x:auto">
        <table class="small" style="width:100%;border-collapse:collapse">
          <thead>
            <tr><th align="left">Metric</th><th align="left">Permission</th><th align="left">Records</th></tr>
          </thead>
          <tbody>${a}</tbody>
        </table>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" data-hc-diag-action="sync-now">Sync Now</button>
        <button type="button" class="btn btn-sm" data-hc-diag-action="perm-activity">Ask Activity Perms</button>
        <button type="button" class="btn btn-sm" data-hc-diag-action="perm-sleep">Ask Sleep Perms</button>
        <button type="button" class="btn btn-sm" data-hc-diag-action="open-settings">HC Settings</button>
      </div>
    </section>
  `}({availability:r,syncState:a});return`
      <!-- 1. Page Title -->
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div>
            <div class="kicker">${e?`Pengaturan • Wearable`:`Settings • Wearables`}</div>
            <h1 style="margin:2px 0 0">${e?`Perangkat Terhubung`:`Connected Devices`}</h1>
          </div>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="back-settings">
            ${e?`Kembali`:`Back`}
          </button>
        </div>
        <p class="small muted" style="margin:0">${e?`Opsional — seluruh fitur latihan AI Coach Saitama tetap berjalan penuh tanpa smartwatch.`:`Optional — all Coach Saitama workout & AI coaching features work fully without a smartwatch.`}</p>
      </div>

      <!-- 2. Current Connection Status (Separated Dimensions — NO single global isConnected) -->
      <div class="panel stack-sm">
        <div class="kicker">${e?`Status Koneksi Saat Ini`:`Current Connection Status`}</div>
        <div class="cd-status-grid">
          <div class="cd-stat-box">
            <span class="small muted">Health Connect</span>
            <strong>${o(u)}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${e?`Sumber Data`:`Data Sources`}</span>
            <strong>${l.length>0?o(l.map(e=>e.displayName).join(`, `)):e?`Belum terdeteksi`:`Not detected`}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">Bluetooth HR</span>
            <strong>${o(f)}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${e?`Sinkronisasi Terakhir`:`Last Successful Sync`}</span>
            <strong class="tabular">${o(p)}</strong>
          </div>
        </div>
      </div>

      <!-- 3. Health Connect Card -->
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div class="row" style="gap:8px;align-items:center">
            ${n(`shield`,18)}
            <h2 style="margin:0">Android Health Connect</h2>
          </div>
          <span class="fm-chip-cyan">${o(u)}</span>
        </div>
        <p class="small muted" style="margin:0">${r.available?e?`Sinkronisasi riwayat langkah, detak jantung, tidur, kalori, jarak, dan komposisi tubuh dari aplikasi pendamping resmi.`:`Sync historical steps, heart rate, sleep, calories, distance, and body composition from official companion apps.`:o(r.reason||(e?`Health Connect hanya tersedia di aplikasi Android.`:`Health Connect is only available in the Android app.`))}</p>
        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="sync-now" ${this.busyAction?`disabled`:``}>
            ${this.busyAction===`sync`?e?`Menyinkronkan...`:`Syncing...`:e?`Sinkronkan Sekarang`:`Sync Now`}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-permissions">
            ${e?`Kelola Izin`:`Manage Permissions`}
          </button>
        </div>
      </div>

      <!-- 4. Live Heart Rate Card -->
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div class="row" style="gap:8px;align-items:center">
            ${n(`heartPulse`,18)}
            <h2 style="margin:0">${e?`Detak Jantung Langsung (BLE)`:`Live Heart Rate (BLE)`}</h2>
          </div>
          <span class="fm-chip-cyan tabular">${s.currentBpm===null?`-- BPM`:`${s.currentBpm} BPM`}</span>
        </div>
        <p class="small muted" style="margin:0">${s.deviceName?`${o(s.deviceName)} • ${o(f)}`:e?`Hubungkan smartwatch (mode Broadcast HR) atau chest strap BLE standar (0x180D) untuk BPM real-time.`:`Connect a broadcasting smartwatch or standard BLE chest strap (0x180D) for real-time BPM.`}</p>
        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="open-live-hr">
            ${n(`heartPulse`,14)} <span>${e?`Buka Live Heart Rate`:`Open Live Heart Rate`}</span>
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="request-disconnect" ${c===`disconnected`&&!s.deviceId?`disabled`:``}>
            ${e?`Putuskan Koneksi`:`Disconnect`}
          </button>
        </div>
      </div>

      <!-- 5. Supported Smartwatch Brands -->
      <div class="panel stack-sm">
        <div class="kicker">${e?`Merek Smartwatch Didukung`:`Supported Smartwatch Brands`}</div>
        <h2 style="margin:0">${e?`Pilih Merek untuk Setup Wizard`:`Choose Brand for Setup Wizard`}</h2>
        <div class="stack-sm">${m}</div>
      </div>

      <!-- 9. Troubleshooting -->
      <div class="panel stack-sm">
        <details>
          <summary class="cd-summary-title">${e?`Pemecahan Masalah (Troubleshooting)`:`Troubleshooting`}</summary>
          <div class="stack-sm small muted" style="margin-top:10px">
            <p style="margin:0"><strong>Garmin:</strong> ${o(r.garminNoticeId)} Body Battery, Stress, dan HRV tidak diasumsikan tersedia di Health Connect.</p>
            <p style="margin:0"><strong>Huawei:</strong> ${e?`Gunakan menu Settings → HR Data Broadcasts untuk live BPM. Huawei Health Kit memerlukan persetujuan vendor.`:`Use Watch Settings → HR Data Broadcasts for live BPM. Huawei Health Kit requires vendor approval.`}</p>
            <p style="margin:0"><strong>Samsung Galaxy Watch:</strong> ${e?`Riwayat sinkron lewat Samsung Health → Health Connect; Samsung Health tidak mengirim live BPM via Health Connect.`:`History syncs via Samsung Health → Health Connect; Samsung Health does not stream live BPM over Health Connect.`}</p>
            <p style="margin:0"><strong>Amazfit &amp; COROS:</strong> ${e?`Pastikan sinkronisasi Health Connect diaktifkan di Zepp / COROS App dan perhatikan batas koneksi Bluetooth bersamaan.`:`Ensure Health Connect sharing is enabled in Zepp / COROS App and mind concurrent Bluetooth limits.`}</p>
            <div class="row cd-action-wrap">
              <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-hc-settings">${e?`Buka Pengaturan Health Connect`:`Open Health Connect Settings`}</button>
              <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-privacy">${e?`Kebijakan Privasi Kesehatan`:`Health Privacy Policy`}</button>
            </div>
          </div>
        </details>
      </div>

      <!-- 10. Separated Disconnect & Privacy Controls (Phase 09 Step 3 & Step 5) -->
      ${(()=>{let n=this.getCurrentUserId(),i=t.wearable.privacyStore.getState(n),a=t.wearable.bluetooth.getRememberedDevice(),o=(r.authorizationState===`authorized`||r.authorizationState===`partial`)&&!i.healthConnectLinkedConfirmed;return`
          <div class="panel stack-sm">
            <div class="kicker">${e?`Privasi & Kontrol Data`:`Privacy & Data Controls`}</div>
            <h2 style="margin:0">${e?`Manajemen Koneksi & Data Kesehatan`:`Disconnect & Privacy Controls`}</h2>
            ${o?`<div class="cd-warning-box small">
                    <div class="stack-sm">
                      <strong>${e?`Konfirmasi Tautan Health Connect untuk Akun Ini`:`Confirm Health Connect Link for This Account`}</strong>
                      <span>${e?`Health Connect bersifat per-ponsel. Konfirmasi secara eksplisit sebelum mengimpor data perangkat ke akun Coach Saitama yang aktif saat ini.`:`Health Connect is device-wide. Explicitly confirm before linking this phone health data to the currently signed-in account.`}</span>
                      <div><button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="confirm-hc-account-link">${e?`Hubungkan Health Connect ke Akun Ini`:`Link Health Connect to This Account`}</button></div>
                    </div>
                  </div>`:``}
            <p class="small muted" style="margin:0">${e?`Data mentah Health Connect diproses lokal dan tidak dikirim ke server cloud tanpa persetujuan. Kelima tindakan berikut terpisah dan tidak menghapus data asli di Health Connect atau aplikasi jam tangan.`:`Raw Health Connect data stays on-device and is not uploaded to cloud servers without consent. These 5 controls are separate and never delete original data in Health Connect or watch apps.`}</p>
            <div class="stack-sm">
              <div class="row cd-action-wrap">
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="request-disconnect" ${c===`disconnected`&&!s.deviceId?`disabled`:``}>
                  ${e?`1. Putuskan Bluetooth Langsung`:`1. Disconnect Live Bluetooth`}
                </button>
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="toggle-auto-sync">
                  ${i.autoHealthSyncEnabled?e?`2. Matikan Sinkron Otomatis`:`2. Disable Auto Sync`:e?`2. Aktifkan Sinkron Otomatis`:`2. Enable Auto Sync`}
                </button>
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-hc-settings">
                  ${e?`3. Cabut Akses Health Connect`:`3. Revoke Health Connect Access`}
                </button>
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="forget-ble-device" ${!a&&!i.rememberedDeviceId?`disabled`:``}>
                  ${e?`4. Lupakan Perangkat Tersimpan`:`4. Forget Remembered Device`}
                </button>
                <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="request-delete-local">
                  ${e?`5. Hapus Data Kesehatan Impor Lokal`:`5. Delete Local Imported Health Data`}
                </button>
              </div>
            </div>
          </div>
        `})()}

      ${h}
    `}renderWizardScreen(e){let t=this.ctx.wearable.getProvider(this.selectedBrand),r=t.getSetupInstructions(e?`id`:`en`),i=t.supportedMethods.includes(`health_connect`),a=t.supportedMethods.includes(`bluetooth_le`),s=this.ctx.wearable.healthConnect.checkAvailability(),c=``;if(this.wizardStep===1)c=`
        <h3>${e?`Langkah 1: Pilih Perangkat`:`Step 1: Select Device`}</h3>
        <p class="small muted">${o(r.displayName??t.displayName)} — ${o(r.historyPath)}</p>
        <div class="stack-sm">
          ${r.caveats.map(e=>`<div class="small muted">&bull; ${o(e)}</div>`).join(``)}
        </div>
        ${r.warnings&&r.warnings.length>0?`<div class="cd-warning-box small">${r.warnings.map(e=>o(e)).join(` `)}</div>`:``}
      `;else if(this.wizardStep===2){let n=r.syncSteps??r.steps;c=`
        <h3>${e?`Langkah 2: Periksa Aplikasi Pendamping`:`Step 2: Check Companion App`}</h3>
        <p class="small muted">${e?`Aplikasi pendamping:`:`Companion app:`} <strong>${o(r.companionAppName??t.displayName)}</strong></p>
        ${r.minAndroidVersionForHistory?`<div class="small muted">${e?`Syarat minimum jalur Health Connect resmi: Android ${r.minAndroidVersionForHistory}+.`:`Minimum Android version for official Health Connect path: Android ${r.minAndroidVersionForHistory}+.`}</div>`:``}
        ${r.vendorApprovalStatus===`REQUIRES_VENDOR_APPROVAL`?`<div class="cd-warning-box small">${e?`Integrasi Huawei Health Kit berstatus REQUIRES VENDOR APPROVAL. Gunakan BLE HR Data Broadcasts untuk live BPM.`:`Huawei Health Kit history integration is REQUIRES VENDOR APPROVAL. Use BLE HR Data Broadcasts for live BPM.`}</div>`:``}
        <ol class="cd-step-list small">
          ${n.map(e=>`<li><strong>${o(e.title)}</strong> — <span class="muted">${o(e.detail)}</span></li>`).join(``)}
        </ol>
      `}else if(this.wizardStep===3)c=`
        <h3>${e?`Langkah 3: Pilih Jenis Koneksi`:`Step 3: Choose Connection Type`}</h3>
        <div class="stack-sm">
          <button type="button" class="cd-choice-btn cd-touch-btn ${this.wizardMode===`health_connect`?`is-selected`:``}" data-wizard-mode="health_connect" ${i?``:`disabled`}>
            <strong>${e?`Sinkronkan data kesehatan`:`Sync health history data`}</strong>
            <span class="small muted">${i?o(r.historyPath):e?`Tidak didukung perangkat BLE polos`:`Unsupported on generic BLE HRM`}</span>
          </button>
          <button type="button" class="cd-choice-btn cd-touch-btn ${this.wizardMode===`bluetooth_le`?`is-selected`:``}" data-wizard-mode="bluetooth_le" ${a?``:`disabled`}>
            <strong>${e?`Pantau detak jantung langsung`:`Monitor live heart rate`}</strong>
            <span class="small muted">${o(r.liveHeartRatePath)}</span>
          </button>
          ${i&&a?`<button type="button" class="cd-choice-btn cd-touch-btn ${this.wizardMode===`both`?`is-selected`:``}" data-wizard-mode="both">
                  <strong>${e?`Keduanya (Riwayat + Live BPM)`:`Both (History + Live BPM)`}</strong>
                  <span class="small muted">${e?`Sinkronisasi Health Connect + sensor BLE saat latihan`:`Health Connect history + BLE live heart rate during workouts`}</span>
                </button>`:``}
        </div>
      `;else if(this.wizardStep===4){let t=this.wizardMode===`health_connect`||this.wizardMode===`both`,n=this.wizardMode===`bluetooth_le`||this.wizardMode===`both`;c=`
        <h3>${e?`Langkah 4: Minta Izin yang Dibutuhkan`:`Step 4: Request Required Permissions`}</h3>
        <p class="small muted">${e?`Coach Saitama hanya meminta izin yang relevan dengan mode pilihan Anda (tidak meminta seluruh izin sekaligus).`:`Coach Saitama only requests permissions needed for your selected mode.`}</p>
        <div class="row cd-action-wrap">
          ${t?`<button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-req-hc">${e?`Minta Izin Health Connect`:`Request Health Connect`}</button>`:``}
          ${n?`<button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-req-ble">${e?`Minta Izin Bluetooth`:`Request Bluetooth`}</button>`:``}
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-permissions">${e?`Lihat Detail Izin`:`Permission Details`}</button>
        </div>
        <div class="small muted">Health Connect: <strong>${o(s.authorizationState)}</strong></div>
      `}else if(this.wizardStep===5){let t=this.wizardMode===`health_connect`||this.wizardMode===`both`,i=this.wizardMode===`bluetooth_le`||this.wizardMode===`both`,a=this.ctx.wearable.bluetooth.isScanning(),s=this.scannedDevices.length>0?this.scannedDevices.map(t=>`
                <button type="button" class="cd-brand-row cd-touch-btn" data-connect-ble-id="${o(t.id)}">
                  <span class="cd-brand-ico">${n(`heartPulse`,16)}</span>
                  <span class="cd-brand-text">
                    <strong>${o(t.name)}</strong>
                    <span class="small muted">${o(t.id)}${t.rssi===null?``:` • ${t.rssi} dBm`}</span>
                  </span>
                  <span class="fm-chip-cyan">${e?`Hubungkan`:`Connect`}</span>
                </button>`).join(``):`<div class="small muted">${a?e?`Memindai perangkat BLE Heart Rate (0x180D)...`:`Scanning for BLE Heart Rate devices (0x180D)...`:e?`Belum ada perangkat BLE dipilih.`:`No BLE device selected yet.`}</div>`;c=`
        <h3>${e?`Langkah 5: Hubungkan Sumber Data / Perangkat`:`Step 5: Connect Data Source or Device`}</h3>
        ${t?`<div class="stack-sm">
                <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-connect-hc" ${this.busyAction?`disabled`:``}>
                  ${this.busyAction===`wizard_hc`?e?`Memeriksa...`:`Checking...`:e?`Hubungkan Sumber Health Connect`:`Verify Health Connect Source`}
                </button>
              </div>`:``}
        ${i?`<div class="stack-sm" style="margin-top:10px">
                ${r.liveHeartRateSteps?`<ol class="cd-step-list small">${r.liveHeartRateSteps.map(e=>`<li><strong>${o(e.title)}</strong> — <span class="muted">${o(e.detail)}</span></li>`).join(``)}</ol>`:``}
                <div class="row cd-action-wrap">
                  <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-ble-scan" ${a?`disabled`:``}>
                    ${a?e?`Memindai...`:`Scanning...`:e?`Pindai Sensor BLE`:`Scan BLE Sensors`}
                  </button>
                  ${a?`<button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="wizard-ble-cancel">${e?`Batalkan Scan`:`Cancel Scan`}</button>`:`<button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="wizard-ble-fallback">${e?`Pindai Alternatif (15 dtk)`:`Fallback Scan (15s)`}</button>`}
                </div>
                <div class="stack-sm">${s}</div>
              </div>`:``}
        ${r.fallbackOptions&&r.fallbackOptions.length>0?`<div class="stack-sm" style="margin-top:10px">
                <div class="kicker">${e?`Opsi Jika Tidak Kompatibel`:`Options If Incompatible`}</div>
                ${r.fallbackOptions.map(e=>`<button type="button" class="cd-choice-btn cd-touch-btn" data-fallback-opt="${e.id}"><strong>${o(e.label)}</strong><span class="small muted">${o(e.description)}</span></button>`).join(``)}
              </div>`:``}
      `}else c=this.wizardStep===6?`
        <h3>${e?`Langkah 6: Verifikasi Data Pertama`:`Step 6: Verify First Data`}</h3>
        <p class="small muted">${this.wizardVerified?e?`Terverifikasi: ${this.wizardVerifySummary}`:`Verified: ${this.wizardVerifySummary}`:e?`Menunggu verifikasi data nyata pertama. Status "Koneksi Berhasil" tidak akan ditampilkan sebelum data atau sensor terverifikasi.`:`Waiting for first real data verification. "Connection Successful" is never displayed until verification passes.`}</p>
        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-verify" ${this.busyAction?`disabled`:``}>
            ${this.busyAction===`verify`?e?`Memverifikasi...`:`Verifying...`:e?`Verifikasi Sekarang`:`Verify Now`}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-live-hr">${e?`Buka Monitor Live HR`:`Open Live HR Monitor`}</button>
        </div>
      `:`
        <h3>${e?`Langkah 7: Ringkasan Koneksi`:`Step 7: Connection Summary`}</h3>
        <div class="cd-stat-box">
          <span class="small muted">${o(r.displayName??t.displayName)}</span>
          <strong>${this.wizardVerified?e?`Koneksi Berhasil Diverifikasi`:`Connection Verified Successfully`:e?`Menunggu Data / Verifikasi`:`Pending Verification / Setup`}</strong>
          <span class="small muted">${this.wizardVerified?o(this.wizardVerifySummary):e?`Belum ada data terverifikasi dari jam tangan. Anda dapat menekan Sinkronkan Sekarang nanti setelah jam selesai sinkron.`:`No verified watch data received yet. Tap Sync Now after your watch finishes syncing.`}</span>
        </div>
        ${this.wizardState?`<div class="small muted">History: <code>${o(this.wizardState.historyBadge)}</code> • Live HR: <code>${o(this.wizardState.liveHeartRateBadge)}</code></div>`:``}
        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="go-home">${e?`Selesai`:`Done`}</button>
          ${this.wizardVerified?``:`<button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="wizard-verify">${e?`Coba Verifikasi Lagi`:`Retry Verification`}</button>`}
        </div>
      `;return`
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div>
            <div class="kicker">Setup Wizard &bull; ${this.wizardStep}/7</div>
            <h1 style="margin:2px 0 0">${o(r.displayName??t.displayName)}</h1>
          </div>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="go-home">${e?`Kembali`:`Back`}</button>
        </div>

        <div class="cd-step-bar" aria-label="Step ${this.wizardStep} of 7">
          ${[1,2,3,4,5,6,7].map(e=>`<span class="cd-step-dot ${e<=this.wizardStep?`is-done`:``}"></span>`).join(``)}
        </div>

        <div class="stack-sm">${c}</div>

        <div class="row-between" style="margin-top:8px;gap:8px">
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="wizard-prev" ${this.wizardStep<=1?`disabled`:``}>
            ${e?`Sebelumnya`:`Previous`}
          </button>
          ${this.wizardStep<7?`<button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="wizard-next">${e?`Lanjut`:`Next`}</button>`:``}
        </div>
      </div>
    `}renderLiveHrScreen(e){let t=this.ctx.wearable.liveHeartRate.getSnapshot(),i=a(t.currentBpm,this.ctx.profile.ageYears,e),c=Date.now(),l=t.isLiveIndicatorVisible?`LIVE`:t.signalFreshness===`signal_lost`?e?`Sinyal perangkat terputus`:`Device signal lost`:t.signalFreshness===`waiting_for_data`?e?`Menunggu data detak jantung`:`Waiting for heart rate data`:e?`Tidak terhubung`:`Disconnected`;return`
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div>
            <div class="kicker">${e?`Detak Jantung Langsung`:`Live Heart Rate`}</div>
            <h1 id="cd-live-device-name" style="margin:2px 0 0">${o(t.deviceName??(e?`Belum ada perangkat`:`No device connected`))}</h1>
          </div>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="go-home">${e?`Kembali`:`Back`}</button>
        </div>

        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <span id="cd-live-indicator" class="fm-chip-cyan ${t.isLiveIndicatorVisible?`cd-is-live`:``}">
            ${o(l)}
          </span>
          <span id="cd-live-age" class="small muted tabular">
            ${e?`Pembaruan:`:`Updated:`} ${o(s(t.lastReceivedAtMs,c,e))}
          </span>
        </div>

        <div class="cd-live-hero">
          <span class="cd-heart-ico">${n(`heartPulse`,28)}</span>
          <div id="cd-live-bpm" class="cd-live-bpm tabular">${t.currentBpm===null?`-- BPM`:`${t.currentBpm} BPM`}</div>
          <div id="cd-live-status-sub" class="small muted">${t.isLiveIndicatorVisible?i?`${o(i.label)} • ${o(i.range)}`:e?`Menerima sinyal langsung`:`Receiving live signal`:t.signalFreshness===`signal_lost`?e?`Sinyal perangkat terputus.`:`Device signal lost.`:e?`Menunggu data detak jantung.`:`Waiting for heart rate data.`}</div>
        </div>

        <div id="cd-live-graph-wrap">
          ${r(t.chartData,e)}
        </div>

        <div class="cd-status-grid">
          <div class="cd-stat-box">
            <span class="small muted">${e?`Rata-rata BPM`:`Average BPM`}</span>
            <strong id="cd-live-avg" class="tabular">${t.averageBpm===null?`--`:`${t.averageBpm} BPM`}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${e?`Maksimum BPM`:`Maximum BPM`}</span>
            <strong id="cd-live-max" class="tabular">${t.maxBpm===null?`--`:`${t.maxBpm} BPM`}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${e?`Zona Detak Jantung`:`Heart Rate Zone`}</span>
            <strong id="cd-live-zone">${i?o(i.label):`--`}</strong>
          </div>
          <div class="cd-stat-box">
            <span class="small muted">${e?`Baterai Sensor`:`Sensor Battery`}</span>
            <strong id="cd-live-battery" class="tabular">${t.batteryPercent===null?`--`:`${t.batteryPercent}%`}</strong>
          </div>
        </div>

        <div class="row cd-action-wrap">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="live-reconnect" ${this.busyAction?`disabled`:``}>
            ${this.busyAction===`reconnect`?e?`Menghubungkan...`:`Connecting...`:e?`Hubungkan Ulang`:`Reconnect`}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="choose-device-wizard">
            ${e?`Pilih Perangkat`:`Select Device`}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="request-disconnect" ${t.connectionStatus===`disconnected`&&!t.deviceId?`disabled`:``}>
            ${e?`Putuskan Koneksi`:`Disconnect`}
          </button>
        </div>
      </div>
    `}patchLiveHeartRateElements(e){if(!this.container||!this.ctx||this.screen!==`live_hr`)return;let n=t()===`id`,i=a(e.currentBpm,this.ctx.profile.ageYears,n),o=Date.now(),c=(e,t)=>{let n=this.container?.querySelector(e);n&&(n.textContent=t)},l=e.isLiveIndicatorVisible?`LIVE`:e.signalFreshness===`signal_lost`?n?`Sinyal perangkat terputus`:`Device signal lost`:e.signalFreshness===`waiting_for_data`?n?`Menunggu data detak jantung`:`Waiting for heart rate data`:n?`Tidak terhubung`:`Disconnected`;c(`#cd-live-device-name`,e.deviceName??(n?`Belum ada perangkat`:`No device connected`)),c(`#cd-live-indicator`,l),c(`#cd-live-age`,`${n?`Pembaruan:`:`Updated:`} ${s(e.lastReceivedAtMs,o,n)}`),c(`#cd-live-bpm`,e.currentBpm===null?`-- BPM`:`${e.currentBpm} BPM`),c(`#cd-live-status-sub`,e.isLiveIndicatorVisible?i?`${i.label} • ${i.range}`:n?`Menerima sinyal langsung`:`Receiving live signal`:e.signalFreshness===`signal_lost`?n?`Sinyal perangkat terputus.`:`Device signal lost.`:n?`Menunggu data detak jantung.`:`Waiting for heart rate data.`),c(`#cd-live-avg`,e.averageBpm===null?`--`:`${e.averageBpm} BPM`),c(`#cd-live-max`,e.maxBpm===null?`--`:`${e.maxBpm} BPM`),c(`#cd-live-zone`,i?i.label:`--`),c(`#cd-live-battery`,e.batteryPercent===null?`--`:`${e.batteryPercent}%`);let u=this.container.querySelector(`#cd-live-graph-wrap`);u&&(u.innerHTML=r(e.chartData,n))}renderPermissionsScreen(e){let t=this.ctx.wearable.healthConnect.checkAvailability(),r=f.map(r=>{let i=function(e,t,n){if(e.status===`web_unavailable`||e.status===`unsupported_os`||e.status===`unsupported_device`)return{label:n?`Tidak didukung`:`Unsupported`,tone:`muted`};if(e.status===`install_required`||e.status===`update_required`||e.status===`requires_androidx_bridge`)return{label:n?`Memerlukan pengaturan`:`Requires setup`,tone:`warn`};let r=e.permissionsByMetric[t];return r===`granted`?{label:n?`Diizinkan`:`Granted`,tone:`ok`}:r===`missing`?{label:n?`Belum diizinkan`:`Not granted`,tone:`warn`}:{label:n?`Tidak tersedia`:`Unavailable`,tone:`muted`}}(t,r.metricKey,e),a=t.available&&i.tone===`warn`;return`
        <div class="cd-perm-row">
          <div class="cd-perm-info">
            <strong>${o(e?r.labelId:r.labelEn)}</strong>
            <span class="small cd-tone-${i.tone}">${o(i.label)}</span>
          </div>
          ${a?`<button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-req-feature="${r.featureGroup}">${e?`Izinkan`:`Allow`}</button>`:`<span class="small muted">${i.tone===`ok`?n(`check`,15):``}</span>`}
        </div>
      `}).join(``);return`
      <div class="panel stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <div>
            <div class="kicker">Health Connect</div>
            <h1 style="margin:2px 0 0">${e?`Izin Data Kesehatan`:`Health Permissions`}</h1>
          </div>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="go-home">${e?`Kembali`:`Back`}</button>
        </div>

        <p class="small muted" style="margin:0">${e?`Coach Saitama hanya meminta izin baca per kategori sesuai kebutuhan fitur. Anda dapat mencabut izin kapan saja di Pengaturan Health Connect.`:`Coach Saitama requests read-only permissions per category as needed. You may revoke permissions anytime in Health Connect settings.`}</p>

        <div class="stack-sm">${r}</div>

        <div class="row cd-action-wrap" style="margin-top:8px">
          <button type="button" class="btn btn-primary btn-sm btn-pill cd-touch-btn" data-action="open-hc-settings">
            ${e?`Kelola Izin di Health Connect`:`Manage Permissions`}
          </button>
          <button type="button" class="btn btn-sm btn-pill cd-touch-btn" data-action="open-privacy">
            ${e?`Kebijakan Privasi`:`Privacy Policy`}
          </button>
        </div>
      </div>
    `}bindEvents(e){if(!this.container||!this.ctx)return;let t=this.container;t.querySelector(`[data-action="back-settings"]`)?.addEventListener(`click`,()=>{this.ctx?.navigate(`settings`)});for(let e of t.querySelectorAll(`[data-action="go-home"]`))e.addEventListener(`click`,()=>{this.screen=`home`,this.activeErrorId=null,this.paint()});for(let e of t.querySelectorAll(`[data-action="open-live-hr"]`))e.addEventListener(`click`,()=>{this.screen=`live_hr`,this.activeErrorId=null,this.paint()});for(let e of t.querySelectorAll(`[data-action="open-permissions"]`))e.addEventListener(`click`,()=>{this.screen=`permissions`,this.activeErrorId=null,this.paint()});t.querySelector(`[data-action="choose-device-wizard"]`)?.addEventListener(`click`,()=>{this.openWizard(`generic`)}),t.querySelector(`[data-action="dismiss-error"]`)?.addEventListener(`click`,()=>{this.activeErrorId=null,this.paint()});for(let e of t.querySelectorAll(`[data-action="request-disconnect"]`))e.addEventListener(`click`,()=>{this.showDisconnectConfirm=!0,this.paint()});t.querySelector(`[data-action="cancel-disconnect"]`)?.addEventListener(`click`,()=>{this.showDisconnectConfirm=!1,this.paint()}),t.querySelector(`[data-action="confirm-disconnect"]`)?.addEventListener(`click`,async()=>{this.showDisconnectConfirm=!1,await this.ctx?.wearable.disconnectLiveBluetooth(),this.wizardVerified=!1,this.statusNotice=e?`Bluetooth langsung berhasil diputuskan.`:`Live Bluetooth disconnected cleanly.`,this.paint()}),t.querySelector(`[data-action="confirm-hc-account-link"]`)?.addEventListener(`click`,()=>{let t=this.getCurrentUserId();this.ctx?.wearable.privacyStore.confirmHealthConnectLink(t),this.statusNotice=e?`Health Connect ditautkan ke akun Coach Saitama ini.`:`Health Connect linked to this Coach Saitama account.`,this.paint()}),t.querySelector(`[data-action="toggle-auto-sync"]`)?.addEventListener(`click`,()=>{let t=this.getCurrentUserId(),n=!(this.ctx?.wearable.privacyStore.getState(t)?.autoHealthSyncEnabled??!0);this.ctx?.wearable.setAutoHealthSyncEnabled(t,n),this.statusNotice=n?e?`Sinkronisasi kesehatan otomatis diaktifkan.`:`Automatic health sync enabled.`:e?`Sinkronisasi kesehatan otomatis dimatikan. Data lama tetap aman.`:`Automatic health sync disabled. Existing data remains safe.`,this.paint()}),t.querySelector(`[data-action="forget-ble-device"]`)?.addEventListener(`click`,async()=>{let t=this.getCurrentUserId();await this.ctx?.wearable.forgetRememberedDevice(t),this.statusNotice=e?`Perangkat Bluetooth yang diingat berhasil dilupakan.`:`Remembered Bluetooth device forgotten.`,this.paint()}),t.querySelector(`[data-action="request-delete-local"]`)?.addEventListener(`click`,()=>{this.showDeleteLocalDataConfirm=!0,this.paint()}),t.querySelector(`[data-action="cancel-delete-local"]`)?.addEventListener(`click`,()=>{this.showDeleteLocalDataConfirm=!1,this.paint()}),t.querySelector(`[data-action="confirm-delete-local"]`)?.addEventListener(`click`,()=>{this.showDeleteLocalDataConfirm=!1;let t=this.getCurrentUserId();this.ctx?.wearable.deleteLocalImportedHealthData(t),this.statusNotice=e?`Data kesehatan impor lokal dihapus. Data asli di Health Connect & jam tangan tetap utuh.`:`Local imported health data deleted. Original data in Health Connect & watch apps is untouched.`,this.paint()});for(let n of t.querySelectorAll(`[data-action="sync-now"]`))n.addEventListener(`click`,async()=>{this.ctx?.wearable.privacyStore.confirmHealthConnectLink(this.getCurrentUserId()),await this.runSyncNow(e)});for(let e of t.querySelectorAll(`[data-action="open-hc-settings"]`))e.addEventListener(`click`,()=>{this.ctx?.wearable.permissions.openHealthConnectSettings()||(this.activeErrorId=`health_connect_unavailable`,this.paint())});t.querySelector(`[data-action="open-privacy"]`)?.addEventListener(`click`,()=>{this.ctx?.wearable.permissions.openPrivacyPolicy()||window.open(`./privacy-health.html`,`_blank`,`noopener`)});for(let e of t.querySelectorAll(`[data-select-brand]`))e.addEventListener(`click`,()=>{let t=e.dataset.selectBrand;this.openWizard(t)});t.querySelector(`[data-action="wizard-prev"]`)?.addEventListener(`click`,()=>{this.wizardStep=Math.max(1,this.wizardStep-1),this.paint()}),t.querySelector(`[data-action="wizard-next"]`)?.addEventListener(`click`,()=>{this.wizardStep=Math.min(7,this.wizardStep+1),this.paint()});for(let e of t.querySelectorAll(`[data-wizard-mode]`))e.addEventListener(`click`,()=>{this.wizardMode=e.dataset.wizardMode,this.paint()});t.querySelector(`[data-action="wizard-req-hc"]`)?.addEventListener(`click`,async()=>{await this.ctx?.wearable.healthConnect.requestPermissionsForFeature(`activity`),await this.ctx?.wearable.healthConnect.requestPermissionsForFeature(`heart_rate`),this.statusNotice=e?`Permintaan izin Health Connect dikirim.`:`Health Connect permission request sent.`,this.paint()}),t.querySelector(`[data-action="wizard-req-ble"]`)?.addEventListener(`click`,async()=>{await this.ctx?.wearable.permissions.request(`bluetooth_le`),this.statusNotice=e?`Permintaan izin Bluetooth dikirim.`:`Bluetooth permission request sent.`,this.paint()}),t.querySelector(`[data-action="wizard-connect-hc"]`)?.addEventListener(`click`,async()=>{await this.runWizardHealthConnectCheck(e)}),t.querySelector(`[data-action="wizard-ble-scan"]`)?.addEventListener(`click`,async()=>{await this.runBleScan(!1,e)}),t.querySelector(`[data-action="wizard-ble-fallback"]`)?.addEventListener(`click`,async()=>{await this.runBleScan(!0,e)}),t.querySelector(`[data-action="wizard-ble-cancel"]`)?.addEventListener(`click`,async()=>{await this.ctx?.wearable.bluetooth.cancelScan(),this.paint()});for(let n of t.querySelectorAll(`[data-connect-ble-id]`))n.addEventListener(`click`,async()=>{let t=n.dataset.connectBleId;t&&await this.runConnectBle(t,e)});for(let n of t.querySelectorAll(`[data-fallback-opt]`))n.addEventListener(`click`,async()=>{let t=n.dataset.fallbackOpt;if(t===`sync_available_health_data`)await this.runSyncNow(e);else if(t===`connect_external_hrm`)await this.openWizard(`generic`);else if(t===`view_compatible_requirements`){let e=this.ctx?.wearable.getProvider(this.selectedBrand)?.getSetupInstructions().officialDocs?.[0];e&&window.open(e,`_blank`,`noopener`)}});t.querySelector(`[data-action="wizard-verify"]`)?.addEventListener(`click`,async()=>{await this.runWizardVerification(e)}),t.querySelector(`[data-action="live-reconnect"]`)?.addEventListener(`click`,async()=>{await this.runLiveReconnect(e)});for(let e of t.querySelectorAll(`[data-req-feature]`))e.addEventListener(`click`,async()=>{let t=e.dataset.reqFeature;await this.ctx?.wearable.healthConnect.requestPermissionsForFeature(t),this.paint()});for(let n of t.querySelectorAll(`[data-err-action]`))n.addEventListener(`click`,async()=>{let t=n.dataset.errAction;await this.handleErrorAction(t,e)})}async openWizard(n){if(!this.ctx)return;this.selectedBrand=n,this.wizardStep=1,this.wizardVerified=!1,this.wizardVerifySummary=``,this.activeErrorId=null,this.screen=`wizard`;let r=this.ctx.wearable.getProvider(n);this.wizardMode=r?.supportedMethods.includes(`health_connect`)?`health_connect`:`bluetooth_le`;let i=new e(this.ctx.wearable);this.wizardState=await i.inspectBrand(n,t()===`id`?`id`:`en`),this.paint()}async runSyncNow(e){if(this.ctx){this.activeErrorId=null,this.setBusy(`sync`);try{let t=await this.ctx.wearable.healthSync.syncNow(this.getCurrentUserId(),`today`);if(this.clearBusy(),!t.ok)this.activeErrorId=u(t.sanitizedErrorCode);else{let n=Object.values(t.snapshot?.recordCountsByMetric??{}).reduce((e,t)=>e+(t??0),0);n===0?this.activeErrorId=`no_new_data`:this.statusNotice=e?`Sinkronisasi selesai (${n} catatan terverifikasi).`:`Sync complete (${n} verified records).`}this.paint()}catch{this.clearBusy(),this.activeErrorId=`sync_failed`,this.paint()}}}async runWizardHealthConnectCheck(e){if(!this.ctx)return;let t=this.ctx.wearable.getProvider(this.selectedBrand);if(t){this.activeErrorId=null,this.setBusy(`wizard_hc`);try{let e=await t.connect({preferredMethod:`health_connect`,userId:this.getCurrentUserId()});this.clearBusy(),e.ok?(this.wizardVerified=!0,this.wizardVerifySummary=e.device?.name??t.displayName,this.wizardStep=6):this.activeErrorId=u(e.errorCode),this.paint()}catch{this.clearBusy(),this.activeErrorId=`sync_failed`,this.paint()}}}async runBleScan(e,t){if(this.ctx){this.activeErrorId=null,this.fallbackScanEnabled=e;try{await this.ctx.wearable.bluetooth.startScan({unfilteredFallback:e}),this.statusNotice=e?t?`Pemindaian alternatif BLE aktif (maks 15 detik).`:`Fallback BLE scan active (max 15s).`:t?`Memindai perangkat BLE Heart Rate (0x180D)...`:`Scanning for BLE Heart Rate devices (0x180D)...`,this.paint()}catch(e){let t=e?.code;this.activeErrorId=u(t),this.paint()}}}async runConnectBle(e,t){if(this.ctx){this.activeErrorId=null,this.setBusy(`ble_connect`);try{await this.ctx.wearable.bluetooth.startHeartRateStream(()=>{},e),this.clearBusy(),this.wizardStep=6,this.statusNotice=t?`Perangkat tersambung. Menunggu paket BPM pertama untuk verifikasi.`:`Device linked. Waiting for first BPM packet to complete verification.`,this.paint()}catch(e){this.clearBusy();let t=e?.code;this.activeErrorId=u(t),this.paint()}}}async runWizardVerification(e){if(this.ctx){this.activeErrorId=null,this.setBusy(`verify`);try{let t=this.ctx.wearable.liveHeartRate.getSnapshot();if(t.isLiveIndicatorVisible&&t.currentBpm!==null){this.clearBusy(),this.wizardVerified=!0,this.wizardVerifySummary=`${t.deviceName??`BLE HRM`} • ${t.currentBpm} BPM`,this.wizardStep=7,this.paint();return}if(this.wizardMode===`health_connect`||this.wizardMode===`both`){let t=this.ctx.wearable.getProvider(this.selectedBrand),n=new Date,r=new Date(n.getTime()-6048e5),i=await t?.sync({userId:this.getCurrentUserId(),startTime:r.toISOString(),endTime:n.toISOString()});this.clearBusy(),i?.ok&&i.metrics.length>0?(this.wizardVerified=!0,this.wizardVerifySummary=e?`${i.metrics.length} catatan terverifikasi dari ${i.sourceApplicationsDetected.join(`, `)}`:`${i.metrics.length} verified records from ${i.sourceApplicationsDetected.join(`, `)}`,this.wizardStep=7):this.activeErrorId=i?.ok?`no_new_data`:u(i?.errorCode),this.paint();return}this.clearBusy(),this.activeErrorId=`data_not_synced`,this.paint()}catch{this.clearBusy(),this.activeErrorId=`sync_failed`,this.paint()}}}async runLiveReconnect(e){if(this.ctx){this.activeErrorId=null,this.setBusy(`reconnect`);try{await this.ctx.wearable.bluetooth.manualReconnect(),this.clearBusy(),this.statusNotice=e?`Terhubung ulang. Menunggu data BPM.`:`Reconnected. Waiting for BPM data.`,this.paint()}catch(e){this.clearBusy();let t=e?.code;this.activeErrorId=u(t),this.paint()}}}async handleErrorAction(e,t){if(!this.ctx)return;let n=this.activeErrorId;this.activeErrorId=null,e===`open_settings`?(n===`bluetooth_disabled`?await this.ctx.wearable.bluetooth.requestEnableBluetooth():n===`ble_permission_denied`?await this.ctx.wearable.permissions.request(`bluetooth_le`):this.ctx.wearable.permissions.openHealthConnectSettings()||(this.screen=`permissions`),this.paint()):e===`view_guide`?(await this.openWizard(this.selectedBrand),this.wizardStep=2,this.paint()):e===`choose_other_device`?(this.screen=`home`,this.paint()):e===`sync_now`?await this.runSyncNow(t):e===`reconnect`?await this.runLiveReconnect(t):this.screen===`wizard`&&this.wizardStep===5?await this.runBleScan(this.fallbackScanEnabled,t):this.screen===`live_hr`?await this.runLiveReconnect(t):await this.runSyncNow(t)}};export{p as ConnectedDevicesController};