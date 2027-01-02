# COACH SAITAMA — Smartwatch Compatibility Matrix

- **Tanggal Pembaruan:** 29 Desember 2026
- **Branch:** `fix/coach-saitama-smartwatch`
- **Arsitektur:** Shared `HealthConnectService` (Android Platform Health Connect API 34+) + Shared `BluetoothService` (Native Android BLE GATT `0x180D` / `0x2A37`, tanpa `navigator.bluetooth` di WebView).
- **Aturan Pelaporan:** Tidak ada simbol centang hijau untuk kemampuan yang belum diverifikasi langsung pada perangkat fisik.

## Definisi Status

| Status | Arti |
|---|---|
| `IMPLEMENTED` | Kode & unit test sudah diimplementasikan penuh; belum divalidasi pada hardware fisik. |
| `VERIFIED ON DEVICE` | Sudah teruji nyata pada HP Android fisik dan jam tangan asli. |
| `REQUIRES DEVICE TEST` | Menunggu pengujian langsung pada HP Android fisik + smartwatch asli. |
| `REQUIRES VENDOR APPROVAL` | Membutuhkan persetujuan akun developer / review kit resmi dari vendor sebelum dapat diaktifkan. |
| `MODEL DEPENDENT` | Ketersediaan fitur bergantung pada model jam, firmware, atau versi aplikasi pendamping. |
| `UNSUPPORTED` | Tidak didukung secara teknis atau tidak disediakan oleh jalur integrasi resmi. |
| `BLOCKED` | Terhambat oleh dependensi eksternal / batasan platform atau jaringan. |

---

## Ringkasan Compatibility Matrix (5 Merek Target + Generic BLE)

| Aspek | Garmin | Huawei | Samsung Galaxy Watch | Amazfit | COROS | Generic BLE HRM (Chest Strap / Armband) |
|---|---|---|---|---|---|---|
| **Health History Capability** | `IMPLEMENTED` (Steps, HR history, Sleep, Active/Total Calories, Distance, Weight, Body Fat via Health Connect; **Body Battery, Stress, Training Readiness, HRV: `UNSUPPORTED`** via HC) | `REQUIRES VENDOR APPROVAL` (Huawei Health Kit) / `MODEL DEPENDENT` (Health Connect hanya jika sumber kompatibel & Google Health Connect tersedia) | `IMPLEMENTED` (Steps, Exercise, Sleep sessions & stages, HR history, Active Calories, Distance, Body Composition via Samsung Health → Health Connect) | `MODEL DEPENDENT` (Zepp → Health Connect langsung pada versi yang mendukung, atau aplikasi perantara yang kompatibel) | `IMPLEMENTED` (Activity, HR history, Sleep via COROS App → Health Connect) | `UNSUPPORTED` (profil BLE `0x180D` hanya menyiarkan detak jantung live) |
| **Live Heart Rate Capability** | `MODEL DEPENDENT` (Garmin Broadcast Heart Rate → BLE `0x180D`) | `MODEL DEPENDENT` (HR Data Broadcasts → BLE `0x180D` pada model yang menyediakan menu) | `MODEL DEPENDENT` / `REQUIRES DEVICE TEST` (Samsung Health **tidak** menyediakan live BPM via HC; BLE hanya jika `0x180D` tersedia; ekstensi Wear OS Health Services & Data Layer siap) | `MODEL DEPENDENT` (Heart Rate Sharing / Broadcast → BLE `0x180D` sesuai model & firmware) | `MODEL DEPENDENT` (Watch Toolbox → Broadcast HR → BLE `0x180D`) | `IMPLEMENTED` (Standard Bluetooth SIG Heart Rate Service `0x180D` / `0x2A37`) |
| **Required Companion Application** | **Garmin Connect** (`com.garmin.android.apps.connectmobile`) | **Huawei Health** (`com.huawei.health`) | **Samsung Health** (`com.sec.android.app.shealth`) + Galaxy Wearable | **Zepp** (`com.huami.watch.hmwatchmanager`) | **COROS App** (`com.coros.coros`) | Tidak wajib (langsung via BLE GATT `0x180D`) |
| **Required Android Version** | **Android 14+ (API 34+)** untuk Garmin Connect → Health Connect resmi; Android 8+ (API 26+) untuk BLE | Android 8+ (API 26+) untuk BLE; Android 14+ (API 34+) bila memakai platform Health Connect *(tidak semua HP Huawei memiliki Google Health Connect)* | Android 14+ (API 34+) untuk jalur platform Health Connect Coach Saitama saat ini; Android 9–13 butuh build `androidx.health.connect` (`BLOCKED` di VM karena HTTP 429 Maven Central) | Android 14+ (API 34+) untuk jalur platform Health Connect Coach Saitama saat ini; Android 8+ (API 26+) untuk BLE | Android 14+ (API 34+) untuk jalur platform Health Connect Coach Saitama saat ini; Android 8+ (API 26+) untuk BLE | Android 8+ (API 26+) dengan hardware Bluetooth Low Energy |
| **Required Permissions** | Health Connect `READ_STEPS`, `READ_HEART_RATE`, `READ_SLEEP`, `READ_ACTIVE_CALORIES_BURNED`, `READ_TOTAL_CALORIES_BURNED`, `READ_DISTANCE`, `READ_WEIGHT`, `READ_BODY_FAT`; BLE `BLUETOOTH_SCAN` (`neverForLocation`), `BLUETOOTH_CONNECT` (atau `ACCESS_FINE_LOCATION` ≤ Android 11) | BLE `BLUETOOTH_SCAN` (`neverForLocation`), `BLUETOOTH_CONNECT` (atau `ACCESS_FINE_LOCATION` ≤ Android 11); Health Connect `READ_*` (opsional jika HC tersedia); OAuth scopes Huawei Health Kit (jika disetujui) | Health Connect `READ_STEPS`, `READ_EXERCISE`, `READ_SLEEP`, `READ_HEART_RATE`, `READ_ACTIVE_CALORIES_BURNED`, `READ_DISTANCE`, `READ_WEIGHT`, `READ_BODY_FAT`; BLE hanya jika memakai `0x180D` | Health Connect `READ_STEPS`, `READ_HEART_RATE`, `READ_SLEEP`, `READ_ACTIVE_CALORIES_BURNED`, `READ_DISTANCE`; BLE `BLUETOOTH_SCAN` & `BLUETOOTH_CONNECT` | Health Connect `READ_STEPS`, `READ_EXERCISE`, `READ_HEART_RATE`, `READ_SLEEP`, `READ_ACTIVE_CALORIES_BURNED`, `READ_DISTANCE`; BLE `BLUETOOTH_SCAN` & `BLUETOOTH_CONNECT` | BLE `BLUETOOTH_SCAN` (`neverForLocation`), `BLUETOOTH_CONNECT` (atau `ACCESS_FINE_LOCATION` ≤ Android 11) |
| **Vendor Approval Requirement** | Tidak diperlukan untuk Health Connect & BLE standar | **`REQUIRES VENDOR APPROVAL`** untuk Huawei Health Kit (akun Huawei Developer, review Health Service Kit, AppGallery Connect, SHA-256 signing fingerprint, OAuth scopes; client secret dilarang di APK) | Tidak diperlukan untuk Health Connect & BLE; aplikasi pendamping Wear OS di masa depan memerlukan rilis Wear OS terpisah | Tidak diperlukan untuk Health Connect & BLE standar | Tidak diperlukan untuk Health Connect & BLE standar | Tidak diperlukan |
| **Device Model Limitations** | Tidak semua model Garmin mendukung BLE HR Broadcast (sebagian model lama hanya ANT+). Body Battery, Stress, Training Readiness, dan HRV tidak diasumsikan tersedia di Health Connect. | Menu *HR Data Broadcasts* tidak tersedia di semua model jam/band Huawei. HP Huawei tanpa GMS tidak memiliki Google Health Connect. | Galaxy Watch tidak menyiarkan BLE `0x180D` secara native. Cakupan metrik Health Connect bergantung versi Samsung Health di HP & jam. | Tidak semua versi Zepp menulis langsung ke Health Connect; menu *Heart Rate Sharing / Broadcast* berbeda antar model & firmware. | Beberapa model COROS memiliki batas jumlah koneksi Bluetooth bersamaan saat Broadcast HR aktif. Coach Saitama **tidak pernah** auto-unpair jam dari akun COROS. | Hanya perangkat yang mengimplementasikan Bluetooth SIG GATT `0x180D` + `0x2A37` dengan properti `NOTIFY`. RR-interval & baterai (`0x180F`) opsional. |
| **Current Implementation Status** | `IMPLEMENTED` (Provider, Android 14+ guard, 6-step sync wizard, 4-step live wizard, unit tests) | `IMPLEMENTED` (BLE wizard & Health Connect check) / `REQUIRES VENDOR APPROVAL` (Huawei Health Kit) | `IMPLEMENTED` (Samsung Health HC provider, 9-step wizard, Wear OS Health Services & Data Layer interfaces) | `IMPLEMENTED` (Zepp & external source detection, model-honest wizard, 3 fallback options, tanpa Google Fit lama) | `IMPLEMENTED` (COROS HC provider, 9-step sync + 6-step live wizard, peringatan Bluetooth bersamaan) | `IMPLEMENTED` (Native BLE GATT `0x180D`/`0x2A37`, parser 8/16-bit, optional Battery & Body Sensor Location) |
| **Physical Testing Status** | `REQUIRES DEVICE TEST` | `REQUIRES DEVICE TEST` | `REQUIRES DEVICE TEST` | `REQUIRES DEVICE TEST` | `REQUIRES DEVICE TEST` | `REQUIRES DEVICE TEST` |
| **Available Fallback** | Ekspor/impor GPX latihan; sensor chest strap BLE eksternal (`GenericBleProvider`) jika model Garmin tidak mendukung BLE HR Broadcast | Sensor chest strap BLE eksternal untuk live BPM; sumber Health Connect pihak ketiga yang kompatibel (bila Google Health Connect tersedia) | Sensor chest strap BLE eksternal atau aplikasi Wear OS HR Broadcast (`0x180D`) untuk live BPM; kontrak Wear OS companion siap diaktifkan | 1) Sinkronkan data kesehatan yang tersedia di Health Connect; 2) Hubungkan sensor detak jantung eksternal (BLE chest strap); 3) Lihat syarat perangkat kompatibel | Ekspor/impor GPX; panduan penyesuaian Bluetooth resmi per model COROS; sensor chest strap BLE eksternal | Input manual sesi latihan & wellness tetap berjalan penuh |

---

## Referensi Dokumentasi Resmi Vendor

1. **Garmin:**
   - https://support.garmin.com/en-US/?faq=JToBEy0jfe6pIygark2Ui5
   - https://support.garmin.com/en-US/?faq=Zj1947s6pqAHzBCAhLhrC9
2. **Huawei:**
   - https://consumer.huawei.com/en/support/content/en-us15827504/
   - https://developer.huawei.com/consumer/en/doc/hmscore-guides/apply-kitservice-0000001050071707
3. **Samsung:**
   - https://developer.samsung.com/health/health-connect-faq.html
4. **Amazfit / Zepp:**
   - https://support.amazfit.com/
5. **COROS:**
   - https://support.coros.com/hc/en-us/articles/360040256531-Supported-3rd-Party-Apps
   - https://support.coros.com/hc/en-us/articles/360040256991-Broadcasting-Heart-Rate
