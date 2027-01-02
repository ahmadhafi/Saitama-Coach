# Draft Perubahan Kebijakan Privasi Data Kesehatan — COACH SAITAMA

> **STATUS: DRAFT — WAJIB DITINJAU & DILENGKAPI SEBELUM RILIS PRODUKSI / GOOGLE PLAY**
>
> Halaman HTML publik yang sesuai disiapkan di `public/privacy-health.html` (akan dapat diakses di `https://www.coachsaitama.my.id/privacy-health.html` setelah deploy produksi yang disetujui) dan ditampilkan secara native di Android melalui `PermissionsRationaleActivity`.

## 1. Data Kesehatan yang Dibaca (Read-Only)
Dengan persetujuan eksplisit per kategori dari pengguna melalui Android Health Connect, Coach Saitama hanya meminta akses baca (*read-only*):
- `READ_STEPS` (Langkah harian & tren mingguan)
- `READ_HEART_RATE`, `READ_RESTING_HEART_RATE`, `READ_HEART_RATE_VARIABILITY` (Riwayat detak jantung, detak jantung istirahat, HRV jika tersedia)
- `READ_SLEEP` (Durasi tidur & tahapan tidur Deep/Light/REM/Awake)
- `READ_ACTIVE_CALORIES_BURNED`, `READ_TOTAL_CALORIES_BURNED` (Kalori aktif & total terbakar — ditampilkan terpisah tanpa perhitungan ganda)
- `READ_DISTANCE`, `READ_EXERCISE` (Jarak tempuh & pencegahan duplikasi sesi latihan)
- `READ_WEIGHT`, `READ_BODY_FAT` (Komposisi tubuh bila diizinkan)
- `READ_OXYGEN_SATURATION` (SpO2 jika tersedia)
- **Bluetooth Low Energy (BLE):** `BLUETOOTH_SCAN` (`neverForLocation`) & `BLUETOOTH_CONNECT` (atau izin legacy Android 8–11 `maxSdkVersion="30"`) khusus untuk membaca layanan standar GATT Heart Rate (`0x180D` / `0x2A37`). Coach Saitama **tidak** menyimpan kata sandi atau kredensial Garmin, Huawei, Samsung, Zepp, maupun COROS.

## 2. Tujuan Penggunaan
Data digunakan semata-mata untuk:
- Menampilkan ringkasan aktivitas harian, detak jantung langsung saat latihan, tren pemulihan/tidur, dan ringkasan energi harian di dalam aplikasi Coach Saitama.
- Membantu pengguna memantau intensitas latihan tanpa pernah menggunakan data kesehatan untuk iklan, analitik pemasaran, atau penjualan data.

## 3. Retensi Data (Data Retention)
- Cache data kesehatan yang diimpor dari Health Connect disimpan secara lokal di perangkat selama akun pengguna aktif dan fitur integrasi wearable diaktifkan.
- Metadata detak jantung sesi latihan opsional (`heartRateAverage`, `heartRateMaximum`, `heartRateMinimum`, sumber perangkat) disimpan bersama riwayat latihan pengguna hingga pengguna menghapus riwayat atau menghapus akun.
- **Tindakan sebelum rilis:** Pemilik aplikasi wajib menetapkan durasi retensi maksimum (misal: pembersihan cache lokal > 30 hari / saat logout) sebelum rilis publik.

## 4. Penyimpanan Lokal & Isolasi Akun (Local Storage)
- Data kesehatan impor dan preferensi wearable disimpan secara lokal di perangkat dan **diisolasi ketat per `userId`**.
- Saat pengguna keluar (*Sign Out*), koneksi BLE dihentikan seketika dan cache kesehatan aktif dibersihkan.
- Karena Android Health Connect bersifat *per-perangkat*, bila akun Coach Saitama lain masuk pada ponsel yang sama, aplikasi **tidak** akan mengimpor catatan Health Connect pemilik perangkat secara otomatis tanpa konfirmasi eksplisit akun yang sedang aktif.

## 5. Pemrosesan Cloud (Cloud Processing)
- **Data mentah Android Health Connect TIDAK dikirim ke server cloud Coach Saitama (`coachsaitama.my.id`) maupun pihak ketiga tanpa persetujuan eksplisit pengguna.**
- Pemrosesan agregasi langkah, tidur, detak jantung, HRV, SpO2, dan BLE live berlangsung 100% lokal di perangkat (*on-device*).
- Hanya ringkasan latihan standar Coach Saitama yang disinkronkan saat pengguna masuk ke akun cloud pribadinya.

## 6. Pencabutan Izin (Permission Revocation)
Pengguna dapat mencabut akses secara terpisah kapan saja:
1. **Putuskan Bluetooth Langsung:** melalui *Pengaturan → Perangkat Terhubung → Putuskan Bluetooth Langsung*.
2. **Matikan Sinkronisasi Otomatis:** melalui tombol *Matikan Sinkronisasi Otomatis* di *Perangkat Terhubung* tanpa menghapus data lama.
3. **Cabut Izin Android Health Connect:** melalui *Pengaturan Android → Health Connect → Izin Aplikasi → Coach Saitama* (atau tombol *Cabut Akses Health Connect* di aplikasi).

## 7. Penghapusan Data (Data Deletion)
- **Lupakan Perangkat Tersimpan:** menghapus perangkat BLE yang diingat dari preferensi aplikasi.
- **Hapus Data Kesehatan Impor Lokal:** tersedia di *Perangkat Terhubung* dengan dialog konfirmasi eksplisit. Tindakan ini **hanya** menghapus salinan cache lokal di Coach Saitama dan **tidak pernah** menghapus data asli di Android Health Connect, Garmin Connect, Huawei Health, Samsung Health, Zepp, atau COROS App.
- **Penghapusan Akun Penuh:** hubungi pengelola Coach Saitama (lengkapi alamat email kontak resmi sebelum rilis publik).

## Hal yang Harus Ditinjau Pemilik Aplikasi Sebelum Rilis
1. Tambahkan email kontak privasi resmi (`coachsaitama.my.id`).
2. Lengkapi *Google Play Health Apps & Health Connect Permissions Declaration* bila didistribusikan melalui Google Play.
3. Audit daftar `READ_*` di `AndroidManifest.xml` agar sesuai *least privilege*.
