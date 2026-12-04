# PD-4: Latihan Rollback & Roll-Forward via GitOps

| Field | Isi |
|---|---|
| Scope | Menguji rollback versi aplikasi di cluster dari `754ea29d6a46` ke `496d0a0f10f0` lewat perubahan Git (`capstone-gitops`), lalu roll-forward kembali ke `754ea29d6a46` |
| Owner | Radya (dibantu Antigravity; area M4) |
| Source / versi | `capstone-gitops` (`6ad1e4d` → `f928574` → `c7276dd`), Argo CD `application/capstone-app` |
| Timestamp | 2026-12-03 16:25:39 – 16:38:12 WIB |
| Method | Mengubah `newTag` di `overlays/dev/kustomization.yaml` → commit & `git push gitea main` → tunggu Argo CD otomatis sync ke ReplicaSet lama → lalu `git revert f928574` & push ke `gitea main` + `origin main` untuk mengembalikan ke `754ea29d6a46` |
| Decision supported | PRD 02 PD-4, ADR-007 (GitOps & rollback melalui Git), Quality Scenario QS6 |

## Observation

1. **Kondisi awal (`16:25 WIB`):**
   - `capstone-app` berjalan dengan image `registry:5000/student/capstone-app:754ea29d6a46`, ReplicaSet `capstone-app-64b8648bc9` (`1/1`), revisi Argo CD `6ad1e4d`.
2. **Langkah Rollback (`754ea29d6a46` → `496d0a0f10f0`):**
   - Commit rollback `f928574` (`ops(dev): rollback capstone-app to 496d0a0f10f0 (PD-4)`) di-push ke `gitea main` pada **`16:25:41 WIB`**.
   - Argo CD mendeteksi commit baru pada polling otomatis dan menyelesaikan sinkronisasi + pod Ready pada **`16:29:18 WIB`** (**217,38 detik** / ~3 menit 37 detik).
   - ReplicaSet `capstone-app-7b4c864fb` (`496d0a0f10f0`) aktif `1/1` (`pod/capstone-app-7b4c864fb-w85f6`), sedangkan `64b8648bc9` turun menjadi `0/0`.
3. **Langkah Roll-Forward (`496d0a0f10f0` → `754ea29d6a46`):**
   - Commit `c7276dd` (`Revert "ops(dev): rollback capstone-app to 496d0a0f10f0 (PD-4)"`) di-push ke `gitea main` dan `origin main` pada **`16:32:57 WIB`**.
   - Argo CD menyelesaikan rekonsiliasi otomatis pada `2026-12-03T09:38:12Z` (**`16:38:12 WIB`**, ~5 menit 15 detik setelah push).
   - ReplicaSet `capstone-app-64b8648bc9` (`754ea29d6a46`) kembali aktif `1/1` (`pod/capstone-app-64b8648bc9-qdkw9`, `0` restart), dan status `Synced` / `Healthy`.

## Interpretation

**Rollback adalah perubahan Git, bukan perintah imperatif `kubectl rollout undo`.** Karena Argo CD menjaga sinkronisasi dari `capstone-gitops`, mengembalikan tag di Git otomatis mengaktifkan kembali ReplicaSet lama (`7b4c864fb`) tanpa perlu build ulang image. Roll-forward kembali ke versi terbaru juga berlangsung bersih lewat `git revert` tanpa meninggalkan drift.

## Limitation

- Rollback mengembalikan versi image aplikasi (`newTag`), tetapi **tidak** mengembalikan skema/migrasi database (migrasi Drizzle bersifat *forward-only*, sehingga versi lama tetap kompatibel hanya jika skema DB tidak memutus kontrak).
- Waktu sinkronisasi (~3,5–5 menit) dipengaruhi interval polling default Argo CD (±3 menit); tidak digunakan webhook Gitea → Argo CD.
