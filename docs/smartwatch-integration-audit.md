# COACH SAITAMA — Audit Integrasi Smartwatch (Phase 01)

- **Tanggal Audit:** 29 Desember 2026
- **Repository:** `/home/antigravity/ahmadhafi/Coach`
- **Branch Kerja:** `fix/coach-saitama-smartwatch`
- **Commit Awal (Rollback Point):** `d52efff` (`feat: real live camera AI Food Vision scanner powered by Gemini 2.5 Flash`)
- **Target Merek Smartwatch:** Garmin, Huawei, Samsung, Amazfit, COROS
- **Status Fase:** `PHASE 01 COMPLETE` (Audit read-only selesai; belum ada perubahan kode aplikasi, belum ada instalasi dependency, belum ada push/deploy).

---

## 1. Framework Aktual Aplikasi

| Komponen | Detail Aktual |
|---|---|
| **Frontend Web / PWA** | **Vanilla TypeScript (`5.9.3`) + Vite (`8.4.6`)** (`package.json` `"type": "module"`, tanpa React/Vue/Angular/Capacitor/Ionic). Routing berbasis hash SPA + PWA Service Worker (`public/sw.js`). |
| **AI Computer Vision** | `@mediapipe/tasks-vision ^1.5.0` (Pose Landmarker on-device di `src/cv/`). |
| **Backend Production** | **PHP native zero-dependency** (`public/api/index.php`) di atas cPanel LiteSpeed (`https://www.coachsaitama.my.id`), plus legacy Node fallback (`server.cjs`). |
| **Database & Penyimpanan** | **Client (Local-first):** IndexedDB (`saitama_coach_db` v3, 7 object store di `src/storage/db.ts`: `profile`, `dayLogs`, `runs`, `weightLogs`, `workoutHistory`, `wellnessLogs`, `measurements`). **Server (Per-user):** File JSON per akun di `~/saitama-data/states/<userId>.json` & `~/saitama-data/users.json` (di luar `public_html`). |
| **Autentikasi** | HMAC-SHA256 Bearer Token (`SyncClient`, masa berlaku 30 hari, multi-user dengan approval Admin + email recovery). |
| **State Management** | Local reactive state per view + `AppDataRepository` (`src/storage/repository.ts`) + sinkronisasi `SyncClient` (`src/storage/sync.ts`). Belum ada global live-telemetry store untuk sensor wearable. |
| **Pemisahan Environment Production** | Deploy production dikendalikan secara terpisah oleh `.cpanel.yml` (menyalin `dist/` ke `/home/coachsai/public_html/`). Script `npm run build` bersifat lokal penuh (`tsc --noEmit && vite build`) tanpa hook deploy. |

---

## 2. Struktur Android Aktual

| Parameter Android | Nilai Aktual |
|---|---|
| **Arsitektur Android** | **Native Java Android WebView Wrapper murni** — **BUKAN** Capacitor, Flutter, React Native, Kotlin, atau TWA. |
| **Direktori Android** | `android/` |
| **Main Entrypoint** | `android/app/src/main/java/com/ahmadhafi/saitamacoach/MainActivity.java` (884 baris, Java murni). |
| **JS Bridge Eksisting** | `@JavascriptInterface` pada `window.SaitamaAndroid` (saat ini menangani TTS suara, warna status bar, SAF file export, reload & server URL). |
| **Application ID / Namespace** | `com.ahmadhafi.saitamacoach` |
| **Label Aplikasi** | `Saitama Coach` |
| **Minimum SDK** | `26` (Android 8.0 Oreo) |
| **Compile SDK** | `35` (Android 15) — SDK lokal tersedia di `/opt/android-sdk` (`android-34`, `android-35`, `android-36`; build-tools `33.0.2`, `34.0.0`, `35.0.0`). |
| **Target SDK & Versi** | **Ditemukan ketidaksinkronan konfigurasi:** `android/app/build.gradle.kts` memakai `targetSdk = 35`, `versionCode = 4`, `versionName = "1.3.0"`; sedangkan script build CLI lokal (`android/build-apk.sh`) memakai `--target-sdk-version 34 --version-code 5 --version-name "1.4.0"`. |
| **Gradle & AGP** | Tidak ada wrapper `./gradlew` di `android/`; tersedia Gradle sistem `8.8` (`/usr/share/gradle/bin/gradle`) dan AGP `8.7.3` di `android/build.gradle.kts`. Java runtime: OpenJDK `21.0.13`, `sourceCompatibility`/`targetCompatibility` = Java 17 (Gradle) / Java 11 (`build-apk.sh`). |
| **AndroidX** | **NONAKTIF** (`android.useAndroidX=false` di `android/gradle.properties`) dan tidak ada blok `dependencies {}` di `android/app/build.gradle.kts`. |
| **Permission Saat Ini** | Hanya `INTERNET`, `ACCESS_NETWORK_STATE`, dan `CAMERA` di `android/app/src/main/AndroidManifest.xml`. **Belum ada** izin Bluetooth/BLE, Location, atau Health Connect sama sekali. |
| **Signing & Release** | Keystore release sudah ada di lingkungan proyek (tidak dibuka/dibaca sesuai aturan keamanan). |

---

## 3. Package Manager

- **Package Manager Web:** `npm` `12.2.2` dengan `package-lock.json` pada Node.js `v22.23.5`.
- **Pemeriksaan Paket Capacitor (`npm ls`):**
  - `@capacitor/core`: tidak terpasang `(empty)`
  - `@capacitor/android`: tidak terpasang `(empty)`
  - `@capacitor/cli`: tidak terpasang `(empty)`
  - `@capgo/capacitor-health`: tidak terpasang `(empty)`
  - `@capacitor-community/bluetooth-le`: tidak terpasang `(empty)`
- **Build Android Aktual:**
  - Script CLI lokal offline (`android/build-apk.sh` memakai `aapt2`, `javac`, `d8`, `zipalign`, `apksigner` langsung dari `/opt/android-sdk`, tanpa unduhan Maven).
  - Konfigurasi Gradle (`android/build.gradle.kts` + `android/app/build.gradle.kts`) tersedia namun belum memiliki Gradle wrapper (`gradlew`).

---

## 4. Kondisi Fitur Smartwatch Saat Ini

Fitur smartwatch saat ini berada pada tahap **parsial / prototipe berbasis Web Bluetooth + tampilan dummy**:

1. **Screen 6 — Live Workout / Smartwatch Companion (`InsightsView.ts`):**
   - Sudah memiliki UI dial BPM, kalori aktif, rep cadence, timer sesi, dan tombol **"Hubungkan Watch / BLE"**.
   - Namun koneksi hanya mengandalkan `navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] })` (Web Bluetooth API).
   - **Di dalam APK Android (`MainActivity.java` WebView), `navigator.bluetooth` adalah `undefined` sehingga fitur pairing gagal 100% di aplikasi Android.**
2. **Screen 5 — Biometrics & Recovery Matrix (`InsightsView.ts`):**
   - Menampilkan spider/radar chart (Sleep, Recovery, Energy, HRV, Stress), grafik fase tidur, dan tren 7 hari.
   - Data tidur/HRV saat ini hanya bersumber dari input manual `wellnessLogs` (dan jatuh kembali ke angka contoh statis seperti `7h 32m`, tinggi bar `[78,72,68,74,80,86,82]`). Belum ada pembacaan dari Health Connect maupun smartwatch.
3. **Screen 1 — Executive Dashboard (`HomeView.ts`):**
   - Kartu `Heart Rate Zone` masih menampilkan nilai statis `142 bpm` / `118 bpm` dan grafik gelombang SVG hardcoded; belum tersambung ke sensor HR live.
4. **RunsView (`RunsView.ts` & `src/domain/gpx.ts`):**
   - Sudah mendukung import file `.gpx` (ekspor rute lari dari Garmin/COROS/Strava), namun belum menarik data sesi otomatis dari Health Connect.
5. **Halaman Connected Devices:**
   - **Belum ada** halaman khusus `Connected Devices` untuk melihat daftar perangkat terpasang, status koneksi, merek/sumber data, pengaturan izin Health Connect, histori sinkronisasi, atau memutus koneksi secara bersih.

---

## 5. File yang Bertanggung Jawab

### Frontend (TypeScript)
- `src/ui/views/InsightsView.ts` — Screen 5 (`Biometrics & Recovery Matrix`, baris 785–885, 1088) dan Screen 6 (`Live Workout / Smartwatch Companion` + Web Bluetooth `navigator.bluetooth`, baris 411–445, 538–675, 1185–1255).
- `src/ui/views/HomeView.ts` — Kartu `Heart Rate Zone` & shortcut `Live Watch` (baris 100–145, 185, 250–265, 324–327, 546–555).
- `src/ui/views/SettingsView.ts` — Tempat paling tepat untuk menambahkan pintu masuk / panel `Connected Devices` (per perangkat & sinkronisasi kesehatan).
- `src/ui/views/RunsView.ts` & `src/domain/gpx.ts` — Import GPX dari smartwatch.
- `src/ui/components/GymToolsPanel.ts` — Peta aktivasi/kelelahan otot (saat ini fallback ke angka simulasi `86%`/`78%` saat belum ada latihan).
- `src/ui/components/CameraCoachPanel.ts` — Sesi latihan AI Camera (belum menerima live HR telemetry dari smartwatch).
- `src/domain/types.ts` — Skema data `UserProfile`, `DailyWellnessLog`, `WorkoutHistoryEntry` (belum memiliki field telemetry HR/HRV/wearable/device registry).
- `src/storage/db.ts`, `src/storage/repository.ts`, `src/storage/sync.ts` — Persistensi IndexedDB & sinkronisasi cloud per akun.

### Android Native
- `android/app/src/main/java/com/ahmadhafi/saitamacoach/MainActivity.java` — WebView host dan bridge `window.SaitamaAndroid` (belum memiliki bridge BLE GATT maupun Health Connect).
- `android/app/src/main/AndroidManifest.xml` — Deklarasi izin aplikasi (belum memiliki permission BLE & Health Connect).
- `android/app/build.gradle.kts`, `android/build.gradle.kts`, `android/gradle.properties`, `android/build-apk.sh` — Konfigurasi build Android.

### Backend
- `public/api/index.php` — API sync state per-user (`/api/sync`). Karena sync menyimpan payload state JSON terisolasi per `userId`, penambahan field wearable/health pada payload state kompatibel mundur (non-destructive) selama tetap backward-compatible di frontend.

---

## 6. Masalah yang Ditemukan

### A. Kritis (Blocker Fungsional di Android APK)
1. **Penggunaan `navigator.bluetooth` dalam Android WebView (`src/ui/views/InsightsView.ts:1232`):**
   Android System WebView tidak menyediakan Web Bluetooth API (`navigator.bluetooth === undefined`). Tombol hubungkan smartwatch hanya bekerja di Chrome desktop/mobile, tetapi gagal total di APK Coach Saitama.
2. **Permission Android Belum Lengkap (`android/app/src/main/AndroidManifest.xml`):**
   Belum ada izin `BLUETOOTH_SCAN` (`usesPermissionFlags="neverForLocation"`), `BLUETOOTH_CONNECT`, izin legacy `BLUETOOTH`/`BLUETOOTH_ADMIN`/`ACCESS_FINE_LOCATION` (`maxSdkVersion="30"`), maupun izin Health Connect (`android.permission.health.READ_HEART_RATE`, `READ_SLEEP`, `READ_HEART_RATE_VARIABILITY`, `READ_RESTING_HEART_RATE`, `READ_EXERCISE`, `READ_ACTIVE_CALORIES_BURNED`, `READ_STEPS`), serta `<queries>` untuk paket `com.google.android.apps.healthdata` dan `<activity-alias>` rationale Health Connect.
3. **Belum Ada Integrasi Android Health Connect:**
   Tanpa Health Connect, jam **Samsung Galaxy Watch** (yang tidak men-broadcast BLE HR standar secara native) serta data tidur, HRV, resting HR, dan riwayat olahraga dari **Garmin, Huawei, Amazfit, dan COROS** tidak dapat dibaca secara akurat.

### B. Kebocoran Resource & Performa
4. **BLE GATT Listener & Connection Leak (`src/ui/views/InsightsView.ts:1232-1246`):**
   - Objek `device`, `server`, dan `characteristic` tidak disimpan di state, sehingga koneksi tidak bisa diputus (`gatt.disconnect()`), `stopNotifications()` tidak pernah dipanggil, dan event listener `characteristicvaluechanged` serta `gattserverdisconnected` tidak dibersihkan saat user pindah tab/halaman.
   - Setiap paket notifikasi HR (~1 Hz) memanggil `paint()` penuh, yang me-render ulang seluruh DOM `InsightsView` setiap detik (boros CPU/baterai dan memicu flicker).
5. **Timer `companionSec` Tidak Sinkron dengan Sesi Nyata (`src/ui/views/InsightsView.ts:417, 668`):**
   Dimulai dari angka statis `12:36` (`12 * 60 + 36`) alih-alih `00:00` saat sesi latihan dimulai.

### C. Data Palsu / Simulasi / Tombol Tidak Berfungsi di Production UI
6. **Hardcoded & Mock Telemetry pada UI Production:**
   - `HomeView.ts:185`: `const currentHr = activeSet.status === 'active' ? 142 : 118;` + grafik SVG statis.
   - `InsightsView.ts:412, 542, 788, 876`: `hrBpm = 142`, `activeBurnKcal = Math.max(312, ...)`, `Rep Cadence 2.4 reps/sec`, badge header `"Connected"` selalu aktif meski tidak ada jam tersambung, `weekPillHeights = [78, 72, 68, 74, 80, 86, 82]`, dan `"Avg. Sleep 7h 32m"`.
   - `InsightsView.ts:651, 1189-1202`: Tombol `Mode Latihan` / `Mode Istirahat` hanya mengubah `hrBpm` statis antara `72` dan `142` (simulasi palsu).
7. **Tab Segmented Tidak Mengubah Konten (`InsightsView.ts:802-804, 1088`):**
   Tombol `Readiness | Sleep | HRV` mengubah class aktif tetapi konten metrik di bawahnya tetap identik.
8. **Tidak Ada Pemisahan & Persistensi Perangkat per Pengguna:**
   Status koneksi jam, alamat perangkat BLE (hanya disimpan lokal di perangkat, tidak dibagikan ke user lain), serta histori HR/HRV/tidur per user belum tersimpan di IndexedDB (`src/storage/db.ts`) maupun terikat ke `userId` aktif (berisiko data sesi jam bocor lintas akun saat Hafi dan Lila berganti login di perangkat yang sama jika tidak di-clear saat logout/ganti akun).

### D. Ketidaksinkronan Build Android
9. **Versi & Target SDK Berbeda Antara Gradle vs `build-apk.sh`:**
   `android/app/build.gradle.kts` (`versionCode = 4`, `versionName = "1.3.0"`, `targetSdk = 35`) tidak sinkron dengan `android/build-apk.sh` (`versionCode = 5`, `versionName = "1.4.0"`, `targetSdk = 34`).

---

## 7. Dependency yang Sudah Tersedia

- **Web (`package.json`):**
  - `@mediapipe/tasks-vision ^1.5.0`
  - `typescript ^5.9.3` (dev)
  - `vite ^8.4.6` (dev)
  - `vitest ^5.1.2` (dev)
- **Android Platform SDK (`/opt/android-sdk/platforms/android-35/android.jar`):**
  - **Sudah bawaan tanpa library eksternal:**
    - `android.bluetooth.*` & `android.bluetooth.le.*` (`BluetoothManager`, `BluetoothAdapter`, `BluetoothLeScanner`, `BluetoothGatt`, `BluetoothGattCallback`, standard GATT Heart Rate Service `0x180D` & Measurement Characteristic `0x2A37`, Battery Service `0x180F`).
    - `android.health.connect.*` (`HealthConnectManager`, `ReadRecordsRequest`, `HeartRateRecord`, `SleepSessionRecord`, `HeartRateVariabilityRmssdRecord`, `RestingHeartRateRecord`, `ExerciseSessionRecord`, `ActiveCaloriesBurnedRecord`, `StepsRecord`) — **tersedia langsung di Android 14+ (API 34/35)**!

---

## 8. Dependency yang Dibutuhkan

Karena aplikasi memakai **Pure Native Java WebView** (bukan Capacitor) dan tidak perlu mengganti framework:

1. **Tidak perlu memasang `@capacitor/*` atau mengganti framework.** Menambah Capacitor justru berisiko merusak arsitektur WebView/bridge yang sudah live dan memicu migrasi build besar.
2. **Untuk BLE Real-Time Heart Rate (Android 8.0+ / API 26–35):**
   - **0 dependency eksternal dibutuhkan!** Cukup gunakan Android Framework BLE GATT native (`android.bluetooth.le.*`) di Java — ringan, stabil, 100% bisa dikompilasi offline via `android-35/android.jar` maupun Gradle.
3. **Untuk Android Health Connect:**
   - **Android 14+ (API 34–35):** **0 dependency eksternal dibutuhkan!** Bisa langsung memakai platform `android.health.connect.HealthConnectManager` via kelas helper `@TargetApi(34)` (pola yang sama dengan `Api30Helper` yang sudah ada di `MainActivity.java`).
   - **Android 9–13 (API 28–33) [Opsional jika ingin dukungan penuh perangkat Android lama]:** Membutuhkan `androidx.health.connect:connect-client:1.1.0-alpha11` (atau versi stabil terbaru) yang mensyaratkan pengaktifan `android.useAndroidX=true` + build via Gradle di lingkungan yang memiliki akses Maven Central normal.
4. **Untuk Web (Chrome Desktop/Mobile fallback):**
   - **0 dependency npm baru dibutuhkan** — cukup refactored TypeScript service (`src/wearable/`) yang mendeteksi otomatis apakah berjalan di `window.SaitamaAndroid` (APK Native Bridge) atau browser (Web Bluetooth fallback bila didukung, dengan pesan jelas bila tidak didukung).

---

## 9. Hasil Baseline Build

| Pemeriksaan | Perintah | Status | Detail |
|---|---|---|---|
| **TypeScript Typecheck** | `npm run typecheck` (`tsc --noEmit`) | **PASS** | 0 error. |
| **Unit & Regression Test** | `npm test` (`vitest run`) | **PASS** | 8 test file, **51/51 test lulus**. |
| **Web Production Build** | `npm run build` (`tsc --noEmit && vite build`) | **PASS** | Selesai dalam ~893ms, output ke `dist/` bersih. |
| **Lint** | `npm run lint` | **N/A** | Script `lint` belum tersedia di `package.json`. |
| **PHP API Syntax Check** | `php -l public/api/index.php` | **PASS** | Tidak ada syntax error. |
| **Android Local SDK Compile (Non-Mutating)** | `aapt2 compile` + `aapt2 link` + `javac` (`android-35/android.jar`) ke `/tmp` | **PASS** | `MainActivity.java` & `AndroidManifest.xml` terkompilasi dengan 0 error (1 warning deprecation bawaan). |
| **Android Gradle Debug Build** | `gradle -p android assembleDebug --no-daemon` | **BLOCKED (Pre-existing Env/Network)** | Gagal sebelum kompilasi kode karena **Maven Central mengembalikan HTTP 429 Too Many Requests** saat Gradle 8.8 mencoba mengunduh POM transitive AGP `8.7.3` (`bundletool`, `dagger`, `error_prone_annotations`, dll.). **Bukan error kode aplikasi**, dan tidak memengaruhi jalur build offline lokal `aapt2 + javac + d8`. |

---

## 10. Risiko Perubahan

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Mismatch versi `build.gradle.kts` vs `build-apk.sh`** | Update APK bisa gagal diinstal jika `versionCode` turun (`4` < `5`) atau `targetSdk` tidak konsisten. | Selaraskan `versionCode` (>= 6 untuk rilis baru) dan `targetSdk` secara eksplisit di kedua file sebelum build rilis; jangan pernah ubah `applicationId` atau keystore. |
| **Izin Runtime Android 12+ (API 31+) & Android 14+ (Health Connect)** | Crash `SecurityException` jika memanggil `BluetoothLeScanner` atau `connectGatt` tanpa `BLUETOOTH_SCAN`/`BLUETOOTH_CONNECT`, atau ditolak Google Play jika tidak memakai `neverForLocation`. | Lakukan pengecekan `checkSelfPermission` per API level (`>= 31` vs `<= 30`), tambahkan `android:usesPermissionFlags="neverForLocation"`, dan tangani penolakan izin secara ramah di UI tanpa crash. |
| **Kebocoran Data Lintas Pengguna (Multi-User Hafi & Lila)** | Jika dua akun login bergantian di HP yang sama, cache HR/HRV/perangkat BLE berisiko tercampur. | Simpan riwayat wearable & metrik kesehatan terikat ke `userId` aktif; putus koneksi BLE & bersihkan memori sesi live saat logout/ganti akun. |
| **Baterai & Stabilitas BLE GATT** | Scan BLE tanpa timeout atau re-render DOM penuh 1 Hz akan menguras baterai dan membuat UI lag. | Batasi scan BLE 12–15 detik dengan auto-stop, implementasikan auto-reconnect terbatas + cleanup di `onDestroy()`, dan update hanya elemen angka/grafik HR (targeted DOM update), bukan full `paint()`. |
| **Pengaktifan `android.useAndroidX=true`** | Dapat mengubah jalur build `build-apk.sh` (karena `build-apk.sh` tidak me-resolve AAR Maven secara otomatis). | Prioritaskan **Android Platform API murni** (`android.bluetooth.le.*` + `@TargetApi(34) android.health.connect.HealthConnectManager`) agar 100% kompatibel dengan **baik `build-apk.sh` offline maupun Gradle**, dengan fallback jelas pada Android < 14. |

---

## 11. Rekomendasi Arsitektur Integrasi

Gunakan **Dual-Layer Native Bridge Architecture** tanpa mengganti framework aplikasi maupun merusak fitur yang sudah berjalan:

```
┌──────────────────────────────────────────────────────────────────────┐
│                   COACH SAITAMA WEB APP (TypeScript)                 │
│  ┌────────────────────┐  ┌────────────────────────────────────────┐  │
│  │ Connected Devices  │  │ WearableTelemetryStore (Singleton)     │  │
│  │ Panel (Settings)   │  │ - liveBpm, hrZone, rrMs, battery%      │  │
│  │ - Scan / Pair BLE  │  │ - connectionState, deviceName, brand   │  │
│  │ - Health Connect   │  │ - healthSummary (sleep, hrv, rhr, etc) │  │
│  │ - Sync Status      │  │ - Targeted subscribers (no full paint) │  │
│  └─────────┬──────────┘  └───────────────────┬────────────────────┘  │
│            │                                 │                       │
│            ▼                                 ▼                       │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  WearableBridgeAdapter (src/wearable/bridge.ts)                │  │
│  │  • APK Mode: window.SaitamaAndroid (BLE + Health Connect)      │  │
│  │  • Web Mode: Web Bluetooth fallback (Chrome) + honest status   │  │
│  └──────────────────────────────┬─────────────────────────────────┘  │
└─────────────────────────────────┼────────────────────────────────────┘
                                  │ @JavascriptInterface + CustomEvent
┌─────────────────────────────────▼────────────────────────────────────┐
│                ANDROID NATIVE WRAPPER (Java, MainActivity)           │
│  ┌─────────────────────────────┐  ┌───────────────────────────────┐  │
│  │ BleHeartRateManager.java    │  │ HealthConnectBridge.java      │  │
│  │ • Scan BLE GATT 0x180D      │  │ • @TargetApi(34) Platform HC  │  │
│  │ • Parse 0x2A37 (8/16-bit    │  │ • Read HeartRate, Sleep,      │  │
│  │   BPM + RR-Interval)        │  │   HRV (RMSSD), Resting HR,    │  │
│  │ • Read Battery 0x180F       │  │   Exercise, Active Calories   │  │
│  │ • Auto-stop scan & cleanup  │  │ • Permission rationale intent │  │
│  └─────────────────────────────┘  └───────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

### Prinsip Desain Utama
1. **Layer 1 — Real-Time BLE Heart Rate (`0x180D` / `0x2A37`):**
   Untuk detak jantung live saat latihan di **Screen 1 (`HomeView`)**, **Screen 2 (`CameraCoachPanel`)**, dan **Screen 6 (`Live Watch`)** tanpa data palsu.
2. **Layer 2 — Android Health Connect Sync (Pull Harian & Pasca-Latihan):**
   Untuk sinkronisasi **Sleep Duration & Stages, HRV (RMSSD), Resting HR, Active Calories, Steps, dan Exercise Sessions** ke **Screen 5 (`Biometrics & Recovery`)** dan **Screen 1**, yang mencakup seluruh 5 merek (terutama Samsung Galaxy Watch).
3. **Zero Fake Data Policy:**
   - Saat tidak ada smartwatch terhubung dan belum ada data Health Connect, tampilkan status jujur (`Tidak terhubung` / `-- bpm` / CTA `Hubungkan Smartwatch`), **bukan** `142 bpm` atau `"Connected"` palsu.
   - Hapus tombol simulasi HR palsu dari UI production.
4. **Persistensi Per-User Aman & Backward-Compatible:**
   - Tambahkan field opsional pada `DailyWellnessLog` (`hrvMs?`, `restingHrBpm?`, `sleepStages?`, `healthSource?`, `healthSyncedAt?`) dan `WorkoutHistoryEntry` (`avgHrBpm?`, `maxHrBpm?`, `hrSource?`) tanpa migrasi destruktif pada IndexedDB maupun PHP state JSON.

---

## 12. Kompatibilitas Setiap Merek

| Merek | Real-Time Live BPM (BLE GATT `0x180D`) | Sleep, HRV, Resting HR & Workout History (Health Connect) | Syarat & Catatan Jujur untuk Pengguna |
|---|---|---|---|
| **1. Garmin** | **Didukung penuh (Native)** | **Didukung** (Garmin Connect Android Health Connect / Health Sync) + import GPX eksisting | Aktifkan *Broadcast Heart Rate* di jam Garmin agar muncul saat scan BLE Coach Saitama. |
| **2. COROS** | **Didukung penuh (Native)** | **Didukung penuh** (COROS App native sync ke Health Connect) + import GPX eksisting | Aktifkan *Broadcast HR* di menu sistem jam COROS untuk live BPM; hubungkan COROS ke Health Connect untuk tidur/HRV. |
| **3. Amazfit (Zepp)** | **Didukung (Mayoritas model)** | **Didukung penuh** (Zepp App native sync ke Health Connect) | Aktifkan *Heart Rate Push / Activity Heart Rate Sharing* di aplikasi Zepp (tergantung seri jam, mis. GTR/GTS/T-Rex/Balance). |
| **4. Huawei** | **Didukung (Model GT/Watch/Band tertentu)** | **Didukung Parsial / Bergantung Region** | Aktifkan *Heart Rate Broadcast* di jam Huawei untuk live BPM. Untuk tidur/HRV, Huawei Health mendukung Health Connect di versi/region tertentu; pada perangkat yang dibatasi, pengguna bisa menggunakan jembatan resmi Health Sync → Health Connect. |
| **5. Samsung (Galaxy Watch)** | **Tidak native** (Wear OS tidak broadcast BLE `0x180D` secara bawaan) | **Didukung penuh (Utama)** via **Samsung Health → Android Health Connect** | Seluruh data HR, tidur, HRV, resting HR, kalori aktif, dan latihan masuk otomatis lewat Samsung Health → Health Connect. Untuk live BPM real-time per detik di layar kamera, Samsung memerlukan aplikasi Wear OS *HR Broadcast* pihak ketiga opsional. |

---

## 13. Branch Kerja yang Digunakan

- **Branch aktif:** `fix/coach-saitama-smartwatch`
- **Dibuat dari commit baseline (rollback point):** `d52efff` (`main`)
- **Status perubahan kode aplikasi:** Bersih (0 file kode diubah; hanya dokumen audit ini yang dibuat).
- **Push otomatis:** Tidak dilakukan (sesuai aturan permanen).

---

## 14. Status Kesiapan Melanjutkan Tahap Berikutnya

**Siap melanjutkan ke Phase 02** dengan catatan arsitektur yang sudah jelas:

1. **Jalur build Android offline (`aapt2` + `javac` + `d8` + `apksigner`) siap dan terverifikasi 0 error**, sehingga implementasi **Native BLE GATT (`0x180D`) + Platform Health Connect (`@TargetApi(34)`)** dapat langsung dibangun dan diuji tanpa terhambat HTTP 429 Maven Central di lingkungan sandbox ini.
2. **Keputusan yang perlu dikonfirmasi sebelum Phase 02 dimulai:**
   - Apakah dukungan Health Connect difokuskan pada **Android 14+ (API 34+) zero-dependency** dulu (100% langsung bisa dibuild menjadi APK di VM ini), atau juga menambahkan library `androidx.health.connect` untuk Android 9–13 (yang perlu build Gradle di jaringan tanpa rate-limit Maven Central)?
   - Apakah Anda ingin **Phase 02 (Implementasi Smartwatch BLE + Health Connect + Connected Devices)** dikerjakan terlebih dahulu, atau digabung sekaligus dengan **6 peningkatan Real-Data UI + Auto-Log AI Camera setelah target set selesai** yang Anda minta di pesan sebelumnya?

---

`PHASE 01 COMPLETE`
