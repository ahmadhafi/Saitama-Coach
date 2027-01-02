# COACH SAITAMA — Smartwatch Production Stability & Data Protection Report (Phase 09)

- **Tanggal:** 2 Januari 2027
- **Branch Kerja:** `fix/coach-saitama-smartwatch` (rollback commit dasar: `d52efff` di `main`)
- **Application ID / Package:** `com.ahmadhafi.saitamacoach` *(tidak diubah)*
- **Arsitektur Aktual:** Vanilla TypeScript + Vite PWA + Native Java Android WebView Wrapper (`android/app/`, API 26–35)
- **Status Deployment:** Lokal di branch pengembangan saja — **tidak** ada `git push`, **tidak** ada deployment production, **tidak** ada perubahan autentikasi / database production / signing key.

---

## 1. Ringkasan Implementasi Phase 09 (Langkah 1–7)

### Step 1 — Automatic Synchronization & Evaluasi Background Sync
- **Implementasi (`src/services/wearable/HealthConnectSyncController.ts`, `src/main.ts`, `src/ui/views/ProgramDetailView.ts`):**
  - **Lifecycle Triggers:** `onAppOpen` (peluncuran aplikasi), `onAppResume` (`visibilitychange` saat kembali aktif), `onPermissionsGranted` (setelah izin diberikan), `syncNow` (manual), dan `onWorkoutCompleted` (setelah sesi latihan selesai).
  - **Sync Interval Control:** Cooldown minimum antar auto-sync (`minAutoSyncIntervalMs`, default 15 menit) sehingga **tidak pernah** melakukan polling Health Connect setiap detik.
  - **Failed Sync Retry:** Retry terbatas (`maxTransientRetries: 2`) dengan jeda backoff hanya untuk error sementara (*transient error*).
  - **Offline Handling:** Pembacaan Health Connect bersifat IPC lokal di perangkat Android sehingga tetap beroperasi offline (`offlineMode: true` dicatat secara eksplisit pada hasil sync tanpa mencoba mengirim data ke server).
  - **Concurrent Sync Prevention & Per-User Lock:** Kunci per pengguna (`inFlightByUser: Map<string, Promise<HealthSyncRunResult>>`) mencegah dua proses sinkronisasi bersamaan untuk akun yang sama, sekaligus memeriksa pergantian akun di tengah operasi agar hasil sync akun lama tidak pernah bocor ke akun baru.
  - **Last Successful & Failed Sync Timestamp:** Dilacak per pengguna dengan indikator kesegaran data (*fresh / aging / stale / never*).
- **Evaluasi Jujur WorkManager & `READ_HEALTH_DATA_IN_BACKGROUND`:**
  - **Status:** **Tidak diaktifkan pada Phase 09** (hanya sinkronisasi foreground berbasis lifecycle Android/WebView).
  - **Alasan Teknis & Kepatuhan:**
    1. APK Android Coach Saitama saat ini memakai Android Platform SDK zero-dependency (`android-35/android.jar`) tanpa `androidx.work:work-runtime` agar tetap stabil dengan jalur build offline `android/build-apk.sh`.
    2. Izin `android.permission.health.READ_HEALTH_DATA_IN_BACKGROUND` hanya tersedia mulai Android 15 (API 35) / Health Connect SDK terbaru dan mewajibkan deklarasi serta peninjauan ketat kebijakan Google Play (*Health Connect Background Read Review*).
    3. Kebutuhan utama Coach Saitama terpenuhi secara penuh melalui sinkronisasi saat aplikasi dibuka, kembali aktif, setelah latihan, dan tombol *Sync Now* tanpa menguras baterai di latar belakang.
  - **Pernyataan Jujur:** Coach Saitama **tidak** menggunakan JavaScript `setInterval` untuk mengklaim sinkronisasi latar belakang.

---

### Step 2 — Bluetooth Session Stability & Evaluasi Android Foreground Service
- **Implementasi (`src/services/wearable/BluetoothService.ts`, `android/app/src/main/java/com/ahmadhafi/saitamacoach/BleHeartRateManager.java`):**
  - **Satu Koneksi BLE Aktif:** `connectHeartRateDevice()` selalu menutup handle GATT lama sebelum menghubungkan perangkat baru.
  - **Nol Listener Ganda:** `sampleListeners` menggunakan `Set` terdeduplikasi dan secara eksplisit dibersihkan saat berpindah perangkat (`isSwitchingDevice`) atau saat `disconnect()` / `resetForLogout()`.
  - **Nol Notifikasi Duplikat:** Filter paket identik dalam jendela `duplicatePacketWindowMs` mencegah pemrosesan paket notifikasi ganda.
  - **Nol Pemindaian Terus-Menerus:** Batas keras `scanTimeoutMs = 15000ms` dengan pembatalan otomatis saat perangkat dipilih, pindah halaman, atau disconnect.
  - **Nol Infinite Reconnect Loop:** Reconnect otomatis dibatasi ketat **4 percobaan** (`2s → 5s → 10s → 20s`), setelah itu berhenti dan menampilkan tombol **Hubungkan Ulang** manual. Auto-reconnect langsung ditekan permanen setelah pengguna menekan *Disconnect* atau *Logout*.
  - **Pembersihan Timer & Callback:** `scanTimeoutTimer`, `firstMeasurementTimer`, `reconnectTimer`, dan `staleCheckInterval` dibersihkan menyeluruh saat sesi berakhir / logout; `MainActivity.onDestroy()` memanggil `bleManager.destroy()` dan mematikan `hcExecutor`.
  - **Isolasi Generasi Sesi (`connectionGeneration`):** Seluruh callback GATT (`onPayload`, `onDisconnect`, `onMetadata`) memeriksa `sessionGen === this.connectionGeneration && !this.loggedOut`. Paket atau event disconnect terlambat dari sesi perangkat lama **dijamin tidak dapat mengubah** state sesi perangkat baru (terverifikasi pada unit test Step 2).
- **Evaluasi Jujur Android Foreground Service (`connectedDevice`) untuk Layar Mati:**
  - **Status:** **Tidak ditambahkan pada Phase 09** untuk menghindari penambahan privilege latar belakang yang tidak perlu.
  - **Analisis Teknis (`targetSdk = 35` / Android 15):** Mempertahankan streaming BLE ketika layar mati atau aplikasi di-background memerlukan izin `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_CONNECTED_DEVICE`, deklarasi `android:foregroundServiceType="connectedDevice"`, notifikasi persisten (`POST_NOTIFICATIONS` pada Android 13+), serta justifikasi kebijakan Google Play.
  - **Batasan Spesifik yang Didokumentasikan:** Karena alur latihan utama Coach Saitama berjalan dengan layar menyala (AI Camera Pose Coach / Workout Timer), BLE live streaming beroperasi optimal saat aplikasi berada di foreground. Jika pengguna mengunci layar atau memindahkan aplikasi ke background dalam waktu lama, sistem Android Doze / jeda WebView dapat menunda pengiriman callback BLE hingga aplikasi kembali aktif (di mana indikator stale/putus dan tombol *Hubungkan Ulang* memulihkan sesi secara aman).

---

### Step 3 — User Data Isolation & Audit Keamanan
- **Isolasi Data per Pengguna:**
  - `WearableUserPrivacyStore` (`src/services/wearable/WearableFeatureConfig.ts`), `HealthConnectSyncController`, `HealthConnectSourceRegistry`, dan `WearableSyncManager` memisahkan state dan cache ketat per `userId` (`saitama_wearable_user_v1:<userId>`).
  - Saat *Sign Out* (`src/ui/views/SettingsView.ts`), `ctx.wearable.resetForUser(prevUserId)` memutus koneksi BLE, menghentikan seluruh timer/listener, menghapus cache memori milik akun sebelumnya, dan menekan auto-reconnect sehingga data akun lama tidak pernah muncul pada akun baru.
- **Perlindungan HP Bersama (*Shared Android Device*):**
  - Karena Health Connect menyimpan data kesehatan tingkat perangkat Android, `src/main.ts` mengaktifkan `requireExplicitAccountLinkForAutoSync: true`.
  - Ketika akun Coach Saitama lain masuk di HP Android yang sama, sinkronisasi otomatis **diblokir** (`skipReason: 'account_link_confirmation_required'`) hingga pengguna secara eksplisit menekan tombol **Konfirmasi Hubungkan Health Connect ke Akun Ini** pada `ConnectedDevicesView.ts` (atau memicu *Sync Now* manual).
- **Audit Privasi, Kredensial & Logging:**
  - **Cloud Upload Data Kesehatan:** Dimatikan ketat (`cloudHealthUploadEnabled: false`). `src/storage/syncClient.ts` tidak pernah mengunggah rekaman mentah Health Connect ke server `coachsaitama.my.id`.
  - **Kredensial Vendor & API Secret Frontend:** Audit `rg` di seluruh `src/services/wearable/` dan `ConnectedDevicesView.ts` memastikan **0 kredensial** Garmin, Huawei, Samsung, Zepp, atau COROS dan **0 API secret** di frontend (`HuaweiProvider` secara eksplisit menegakkan `clientSecretAllowedInApk: false`).
  - **Production Console Logs:** Audit `rg "console\." src/services/wearable/ src/ui/views/ConnectedDevicesView.ts` mengembalikan **0 kemunculan** (`CLEAN_NO_CONSOLE`) — tidak ada data kesehatan sensitif yang dicetak ke console production.
  - **Sanitasi Laporan Debug Publik:** `buildSanitizedPublicDebugReport()` (`WearableFeatureConfig.ts`) menghapus `userId`, token, device ID/MAC BLE, serta angka metrik kesehatan mentah sebelum laporan diagnostik ditampilkan atau dibagikan.

---

### Step 4 — Cache & Deduplication (`src/services/wearable/utils/DataDeduplicator.ts`)
- **Kunci Deterministik (`buildKey`):** Mempertimbangkan `userId`, `sourceApplication`, `externalRecordId` (jika tersedia), `metricType`, `startTime`, `endTime`, `measurementTimestamp`, serta penanda zona waktu (`Z` / `±HH:MM` / `local`).
- **Propagasi Pembaruan Rekaman:** Rekaman dengan `externalRecordId` yang sama dan `lastSyncTimestamp` lebih baru menggantikan versi lama agar perubahan data dari jam/aplikasi pendamping ikut terbarui.
- **Rekonsiliasi Penghapusan & Perubahan Sumber (`reconcileWindow`):** Rekaman di dalam jendela waktu sinkronisasi yang tidak lagi ada di sumber Health Connect (atau berasal dari sumber yang dicabut) dihapus dari cache lokal, sementara riwayat di luar jendela waktu tetap terjaga utuh.
- **Pencegahan Double Counting Multi-Perangkat (`deduplicateCrossDeviceOverlaps`):** Ketika dua perangkat/sumber berbeda mencatat metrik kumulatif (`steps`, `active_calories`, `total_calories`, `distance`, `sleep_duration`) pada jendela waktu yang tumpang tindih untuk pengguna yang sama, sistem mempertahankan satu rekaman terbaik berdasarkan pilihan sumber utama pengguna (`primarySources`) atau peringkat kualitas/kesegaran data.

---

### Step 5 — Disconnect & Privacy Controls
Lima tindakan dipisahkan secara tegas di `WearableManager.ts` dan layar `ConnectedDevicesView.ts` (Screen 01 — *Kontrol Koneksi & Privasi*):

| # | Tindakan | Efek | Data yang Tetap Aman |
|---|---|---|---|
| 1 | **Putuskan Bluetooth Live** (`disconnectLiveBluetooth`) | Memutus sesi BLE GATT aktif dan menghentikan auto-reconnect | Cache Health Connect, pengaturan auto-sync, izin OS, riwayat latihan |
| 2 | **Matikan Sinkronisasi Kesehatan Otomatis** (`setAutoHealthSyncEnabled(userId, false)`) | Menghentikan trigger sync otomatis (app launch / resume / post-workout) | Izin Health Connect tetap utuh; *Sync Now* manual tetap tersedia |
| 3 | **Cabut Akses Health Connect** (`openHealthConnectRevokeSettings`) | Membuka langsung pengaturan izin Health Connect OS Android | Data di Health Connect & aplikasi jam tetap utuh |
| 4 | **Lupakan Perangkat Tersimpan** (`forgetRememberedDevice`) | Menghapus perangkat BLE yang diingat & membatalkan pending reconnect | Data impor Health Connect & riwayat latihan tetap utuh |
| 5 | **Hapus Data Kesehatan Lokal** (`deleteLocalImportedHealthData`) | Memerlukan **dialog konfirmasi eksplisit**; menghapus cache impor lokal untuk akun aktif & melepas tautan akun | **TIDAK pernah** menghapus data di Android Health Connect, Garmin Connect, Samsung Health, Huawei Health, Zepp, atau COROS |

- **Draft Kebijakan Privasi (`docs/privacy-policy-health-draft.md` & `public/privacy-health.html`):** Telah dilengkapi mencakup seluruh 7 elemen wajib:
  1. Daftar metrik data yang dibaca (read-only).
  2. Tujuan penggunaan tiap metrik.
  3. Kebijakan retensi data.
  4. Penyimpanan lokal & isolasi akun pada HP bersama.
  5. Transparansi pemrosesan cloud (data mentah Health Connect **tidak** dikirim ke server cloud).
  6. Prosedur pencabutan izin (*permission revocation*).
  7. Prosedur penghapusan data lokal (*data deletion*).

---

### Step 6 — Audit Performa
| Aspek | Evaluasi & Mitigasi Terimplementasi |
|---|---|
| **Memory Usage** | `LiveWorkoutHeartRateStore` menggunakan ring buffer terbatas (maksimal 360 titik grafik & 7.200 sampel sesi) sehingga bebas memory leak pada sesi latihan panjang. |
| **Bluetooth Scan Duration** | Dibatasi keras 15 detik (`scanTimeoutMs = 15000`); scan langsung berhenti saat perangkat dipilih atau dibatalkan. |
| **Chart Rendering Performance** | Pembaruan grafik SVG dan angka BPM di `ConnectedDevicesView`, `InsightsView`, dan `ProgramDetailView` menggunakan update terarah & throttle, bukan full-page re-render. |
| **CPU & Camera Performance** | Pada `CameraCoachPanel.ts`, HUD BLE menggunakan pembaruan `textContent` yang di-throttle `>= 500ms`, sepenuhnya terpisah dari loop `requestAnimationFrame` deteksi pose MediaPipe sehingga tidak memperlambat FPS kamera. |
| **Battery Impact** | Nol polling 1 detik ke Health Connect; interval cooldown 15 menit; backoff reconnect terbatas 4 percobaan; tidak ada background service/polling tersembunyi. |
| **Database Write Frequency** | `LiveWorkoutHeartRateStore` melakukan batching penyimpanan; ringkasan HR workout hanya ditulis satu kali saat sesi latihan selesai (bukan setiap detik per paket BLE). |
| **UI Framework Re-renders** | Coach Saitama menggunakan Vanilla TypeScript + Vite (bukan React) sehingga tidak ada overhead re-render Virtual DOM; `ConnectedDevicesView` dipecah sebagai lazy chunk (`59.27 kB` / gzip `14.48 kB`). |
| **Resource Cleanup** | Setiap view mengembalikan disposer cleanup saat perpindahan rute di `src/main.ts`; `MainActivity.onDestroy()` membersihkan `BleHeartRateManager` dan `ExecutorService`. |

---

### Step 7 — Feature Control (`src/services/wearable/WearableFeatureConfig.ts`)
- **Mekanisme Konfigurasi Minimal:**
  - Build-time flag: `VITE_WEARABLE_ENABLED=false` menonaktifkan fitur wearable pada saat build.
  - Runtime override: `setWearableFeatureOverride(false | true | null)` (menyimpan ke `localStorage` + fallback in-memory untuk lingkungan test/private browsing).
  - Status jalur pengujian: default `true` sehingga seluruh test suite Phase 03–09 menguji jalur integrasi wearable penuh; status production tidak diubah otomatis.
- **Fallback Aman saat Dinonaktifkan:**
  - Rute `#/devices` otomatis jatuh kembali (*fallback*) ke `SettingsView`.
  - Kartu *Perangkat Terhubung* pada `SettingsView` disembunyikan bersih.
  - `HealthConnectSyncController` mengembalikan `{ skipped: true, skipReason: 'feature_disabled' }` dan `WearableManager.syncAll()` mengembalikan hasil kosong yang aman tanpa error.
  - Seluruh fitur inti Coach Saitama (Login, Home, Workout, AI Camera Coach, Food Scanner, Nutrition, Insights) tetap berjalan stabil seperti sebelum integrasi wearable.

---

## 2. Hasil Verifikasi Otomatis

| Pemeriksaan | Perintah | Status | Detail |
|---|---|---|---|
| **TypeScript Typecheck** | `npm run typecheck` (`tsc --noEmit`) | **PASS** | 0 error (`strict: true`, `noUncheckedIndexedAccess: true`). |
| **Unit & Integration Tests** | `npm test` (`vitest run`) | **PASS** | **15/15 file, 105/105 test lulus** (termasuk `tests/phase09StabilityAndPrivacy.test.ts` — 5/5 test untuk Step 1–5 & 7). |
| **Lint** | `npm run lint` | **N/A** | Script `lint` belum didefinisikan di `package.json` proyek; pengecekan statis dijalankan via `tsc --noEmit`. |
| **Web Production Build** | `npm run build` | **PASS** | Selesai dalam `827ms`, **0 warning**; `ConnectedDevicesView` ter-split (`59.27 kB` / gzip `14.48 kB`). |
| **PHP API Syntax Regression** | `php -l public/api/index.php` | **PASS** | No syntax errors detected. |
| **Security & Console Audit** | `rg` secrets & `console.*` pada modul wearable | **PASS** | 0 secret/credential vendor di frontend, 0 `console.*` pada modul wearable. |
| **Android SDK Debug Compile** | `aapt2 compile/link` + `javac -source 11` (5 file Java) + `d8 --min-api 26` | **PASS** | `classes.dex` (`87 KB`), 0 error kompilasi terhadap `android-35/android.jar`. |
| **Android Gradle `assembleDebug`** | `gradle -p android assembleDebug` | **ENV LIMITATION (PRE-EXISTING)** | Maven Central mengembalikan HTTP 429 pada VM sandbox (bukan regresi kode; jalur SDK lokal `android/build-apk.sh` lulus 100% offline). |

---

## 3. Pengujian yang Memerlukan HP Fisik (`REQUIRES PHYSICAL DEVICE`)

Pengujian berikut **tidak dapat** diverifikasi pada VM sandbox tanpa HP Android & jam fisik (`adb devices` kosong), sehingga wajib dijalankan sebelum rilis publik ke pengguna:

1. **Shared-Phone Multi-Account Isolation (Android 14+):**
   - Login Akun A → konfirmasi tautan Health Connect → *Sync Now* → verifikasi data tampil.
   - Logout Akun A → pastikan koneksi BLE putus & cache memori kosong → Login Akun B di HP yang sama → pastikan auto-sync diblokir dengan banner konfirmasi eksplisit dan data Akun A **tidak muncul** di Akun B.
2. **Real BLE Session Switching & Rogue Packet Isolation:**
   - Hubungkan Sensor BLE A (mis. Garmin Broadcast HR) → aktifkan live stream → beralih ke Sensor BLE B (mis. COROS / chest strap) → pastikan koneksi A tertutup bersih di level Android GATT dan tidak ada duplikasi BPM atau lonjakan angka dari A.
3. **Screen-Off / Background Workout Limitation Check:**
   - Mulai latihan dengan Monitor HR BLE aktif → kunci layar 2–5 menit → buka kembali aplikasi → verifikasi indikator *Sinyal perangkat terputus* / *Menunggu data* muncul jujur tanpa angka BPM basi dan tombol *Hubungkan Ulang* memulihkan koneksi dengan bersih.
4. **30-Minute Camera + BLE Endurance & Battery Check:**
   - Jalankan AI Camera Pose Coach bersamaan dengan streaming BLE 1Hz selama 30 menit → verifikasi FPS kamera tetap lancar, penggunaan RAM WebView stabil, suhu perangkat normal, dan ringkasan HR tersimpan 1 kali saat workout selesai.
5. **Real Health Connect Reconciliation & Multi-Device Deduplication:**
   - Sinkronkan data dari 2 aplikasi (mis. Garmin Connect + Samsung Health) di hari yang sama → pilih sumber utama di Coach Saitama → verifikasi tidak terjadi double-counting langkah/kalori dan penghapusan rekaman di Health Connect ikut tersinkron saat *Sync Now*.
6. **5 Privacy & Disconnect Actions End-to-End:**
   - Uji masing-masing dari 5 tombol (Disconnect BLE, Toggle Auto-Sync Off, Revoke Health Connect OS Settings, Forget Device, Delete Local Imported Data dengan dialog konfirmasi) dan pastikan data asli di aplikasi Health Connect / Garmin / Samsung / Zepp / COROS tidak ikut terhapus.

---

`PHASE 09 COMPLETE`
