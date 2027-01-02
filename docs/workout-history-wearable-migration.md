# Workout History Wearable Metadata — Local Additive Schema & Rollback Note

- **Branch:** `fix/coach-saitama-smartwatch`
- **Phase:** `PHASE 08 — INTEGRATE REAL WEARABLE DATA INTO EXISTING APPLICATION FEATURES`
- **Production DB Impact:** **ZERO destructive migration.** Coach Saitama stores `WorkoutHistoryEntry` objects in IndexedDB (`history` object store, `src/storage/db.ts`) and JSON sync payload (`syncClient.ts`).

## 1. Additive Optional Fields (`WorkoutHistoryEntry`)
Ditambahkan secara opsional dan 100% *backward-compatible* pada `src/domain/types.ts`:

```ts
heartRateAverage?: number;
heartRateMaximum?: number;
heartRateMinimum?: number;
heartRateSource?: string;
heartRateSampleCount?: number;
wearableBrand?: string;
wearableModel?: string;
wearableConnectionMethod?: string;
```

### Aturan Kompatibilitas
1. Seluruh entri `WorkoutHistoryEntry` lama yang tidak memiliki 8 field di atas tetap dibaca dan ditampilkan normal tanpa perlu upgrade versi IndexedDB (`DB_VERSION` tidak berubah).
2. Jika pengguna berolahraga tanpa smartwatch atau tanpa sampel HR nyata (`sampleCount <= 0`), `buildWorkoutHeartRateMetadata()` mengembalikan `{}` sehingga tidak ada field kosong atau angka `0` palsu yang ditulis.
3. Pencegahan duplikasi workout (`isDuplicateHealthConnectWorkout()`): saat membaca riwayat latihan dari Health Connect, kandidat yang tumpang-tindih waktu (`±5 menit`) atau memiliki `externalId` sama dengan entri yang sudah dicatat Coach Saitama tidak ditambahkan ulang.

## 2. Prosedur Rollback (Jika Diperlukan)
Karena perubahan bersifat murni aditif tanpa perubahan skema tabel SQL atau versi IndexedDB:
1. Hapus spread `...this.lastSessionHrMeta` saat menyimpan `historyEntry` di `src/ui/views/ProgramDetailView.ts`.
2. Hapus tampilan ringkasan HR opsional di `renderSummary()` (`ProgramDetailView.ts`) dan baris riwayat di `InsightsView.ts`.
3. Field opsional yang mungkin sudah tersimpan di entri lokal lama diabaikan secara aman oleh pembaca lama tanpa kehilangan data riwayat workout.
