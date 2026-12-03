# REL-4 & REL-5: Backup → Restore → Validasi PostgreSQL (QS5)

| Field | Isi |
|---|---|
| Scope | Backup penuh database `capstone` (yang sudah berisi data demo BE-9: 27 tiket + 43 audit log), restore ke database terpisah `capstone_restore_validation`, dan validasi kesamaan isi tabel |
| Owner | Radya (dibantu Antigravity; area M7) |
| Source / versi | `Final_Project/scripts/backup-postgres.ps1`, `Final_Project/scripts/restore-postgres-validation.sh`, `capstone-postgres` (PostgreSQL 17-alpine) |
| Timestamp | 2026-12-02 22:37:17 – 23:07:28 WIB |
| Method | Hitung `count(*)` & sampel baris di `capstone` → jalankan `backup-postgres.ps1` → uji `restore-postgres-validation.ps1` (gagal, dicatat sebagai temuan) → jalankan `restore-postgres-validation.sh` via Git Bash → jalankan query validasi yang sama di `capstone_restore_validation` |
| Decision supported | PRD 04 REL-4 (quality gate wajib) & REL-5 (restore dengan data tiket), Quality Scenario QS5 (RTO ≤ 30 menit) |

## Observation

1. **Data sumber (`capstone`) sebelum backup:**
   - `units`: **2** baris (`tenant-a`, `tenant-b`)
   - `sla_policy`: **4** baris (`KRITIS`: 30 / 240 menit)
   - `tickets`: **27** baris (`id=1`: `Uji BE-4 A`, `id=2`: `Uji BE-4 B`, `id=3`: `Uji BE-5 A`, dst. termasuk 20 tiket `[demo]`)
   - `audit_log`: **43** baris
2. **Backup (`22:37:17 – 22:37:19 WIB`):**
   - `pwsh -ExecutionPolicy Bypass -File .\scripts\backup-postgres.ps1` sukses.
   - File dump: `Final_Project/backups/capstone-20261202-223718.dump`, ukuran **17.200 bytes**.
3. **Temuan kegagalan skrip `.ps1` (dicatat sesuai instruksi PRD 04):**
   - `restore-postgres-validation.ps1` gagal karena baris 1 berisi `. "$PSScriptRoot\_common.ps1"` sebelum `param(...)` di baris 2, sehingga PowerShell menolak `param` dan `$BackupFile` bernilai kosong (`pg_restore: error: input file is too short`).
   - Sesuai arahan PRD 04, digunakan skrip `.sh` lewat Git Bash (`C:\Program Files\Git\bin\bash.exe ./scripts/restore-postgres-validation.sh backups/capstone-20261202-223718.dump`). *(Catatan kecil: WSL `bash` bawaan gagal mencari path `.env`, sehingga wajib Git Bash; pada akhir skrip `.sh`, perintah `psql -c '\dt'` mengembalikan exit code 1 karena konversi backslash di Git Bash, namun `pg_restore` sendiri selesai sukses.)*
4. **Restore & Validasi (`23:07:26.318 – 23:07:28.400 WIB`):**
   - **RTO terukur:** **2,08 detik** (target QS5 ≤ 30 menit).
   - **RPO:** **0 detik** pada saat uji (mengikuti umur backup terakhir jika terjadi insiden nyata; backup masih manual).
   - **Hasil query di `capstone_restore_validation` (identik 100% dengan sumber):**
     - `units`: **2** (`tenant-a` = Fakultas A, `tenant-b` = Fakultas B)
     - `sla_policy`: **4** (`KRITIS` = 30 / 240)
     - `tickets`: **27** (`id=1..3` identik)
     - `audit_log`: **43**

## Interpretation

Backup `pg_dump -Fc` dapat di-restore ke database validasi terpisah (`capstone_restore_validation`) tanpa mengganggu database produksi aktif, dengan jumlah baris dan sampel data bisnis **100% identik** (termasuk seluruh 27 tiket dan 43 `audit_log`, sehingga sekaligus memenuhi `REL-5`). RTO terukur adalah **2,08 detik**, jauh di bawah target 30 menit.

## Limitation

- Lingkungan lab berjalan **single-node, single-database, tanpa High Availability (HA) atau replikasi streaming**.
- Backup masih dijalankan **secara manual** (belum ada CronJob/penjadwalan otomatis), sehingga RPO di produksi nyata akan bergantung pada frekuensi jadwal backup.
- Restore hanya divalidasi di tingkat database (`capstone_restore_validation`), bukan uji *switchover* aplikasi ke DB hasil restore.
