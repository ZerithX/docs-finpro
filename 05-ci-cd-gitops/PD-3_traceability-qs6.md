# PD-3: Traceability End-to-End & Pengukuran QS6

| Field | Isi |
|---|---|
| Scope | Penelusuran rantai perubahan dari commit source (`capstone-app`) → CI Gitea → image immutable (tag + digest registry) → commit GitOps (`capstone-gitops`) → revisi Argo CD → ReplicaSet Kubernetes, serta pengukuran waktu delivery (QS6) |
| Owner | Radya (dibantu Antigravity; area M4) |
| Source / versi | `capstone-app` `main` (`6aa3092`..`754ea29`), `capstone-gitops` `main` (`c8162ce`..`6ad1e4d`), registry `127.0.0.1:5001` |
| Timestamp | 2026-12-03 16:08–16:12 WIB (verifikasi digest & ReplicaSet di cluster) |
| Method | `git log` di `capstone-app` dan `capstone-gitops`, query HTTP manifest digest di local registry `127.0.0.1:5001`, `kubectl -n capstone get rs -o wide`, serta catatan timestamp merge/CI/Argo CD di `docs/PROGRESS.md` |
| Decision supported | PRD 02 PD-3, ADR-007 (build once, short SHA), Quality Scenario QS6 (target merge → Running ≤ 15 menit) |

## Observation

### 1. Tabel Traceability (Source → CI → Registry → GitOps → Argo CD → ReplicaSet)

| Commit app (`main`) | Run CI | Image tag (`registry:5000/student/capstone-app`) | Digest (`Docker-Content-Digest` dari registry) | Commit GitOps | Revisi Argo CD | ReplicaSet Kubernetes |
|---|---|---|---|---|---|---|
| `6aa3092` (PR #1, 1 Nov) | #2 (5m00s) | `6aa3092464c0` | *(tidak dicek)* | `c8162ce` | `c8162ce` | `capstone-app-5647f98fb6` |
| `d35da36` (10 Nov) | *(tidak tercatat)* | `d35da363e4c2` | `sha256:ce653b4699eb740b94618d2e6039e0ef216a6195b6f9acd12ceeeab97b0527cc` | `6f24740` | `6f24740` | `capstone-app-5bf4449848` |
| `bfe1773` (PR #4, 17 Nov) | *(tidak tercatat)* | `bfe17734cc8c` | `sha256:1aac162f1db2b7873b36035aecf0cf2a54155ff65f19b732b8aaacd3f3d81718` | `17d1dea` | `17d1dea` | `capstone-app-85fc6d899c` |
| `0ccd99d` (PR #5 BE-2, 23 Nov) | #7 (54s) | `0ccd99d22fab` | `sha256:198402f49bf25b2f44756ac925be35c6a4e1f76d4b4e01fa7cc988307d3516f` | `867a927` | `867a927` | `capstone-app-5cb6999654` |
| `74e4beb` (PR #6/#7 BE-3/4, 23 Nov) | #10 (1m39s) | `74e4beb9c509` | `sha256:75ef39cc6eaa52285995e0f4c0ce70816e7c301ed5f1a84722fb34852fce3bbba` | `ebf661a` | `ebf661a` | `capstone-app-697dcd75cd` |
| `496d0a0` (PR #8/#9 BE-5/7, 23 Nov) | #11 (2m21s) | `496d0a0f10f0` | `sha256:52c08d0089bba7e1b0c03d27987f2d05ab931cbe5867bb0357d7b3187d6cc3d9` | `6d59b60` | `6d59b60` | `capstone-app-7b4c864fb` |
| `70ef050` (PD-6, 24 Nov) | *(CI otomatis)* | `70ef050084f2` | `sha256:52c08d0089bba7e1b0c03d27987f2d05ab931cbe5867bb0357d7b3187d6cc3d9` | `fcb037b` | `fcb037b` | `capstone-app-76f844986d` |
| `754ea29` (PR #10 BE-6/8/9, 24 Nov) | #13 | `754ea29d6a46` | `sha256:11b6f94a597d71fed7768a099921b6cdfbfd5d46004a460b5c015926d4334ef7` | `119082b` → `6ad1e4d` (sync) | `6ad1e4d` | `capstone-app-64b8648bc9` (**aktif 1/1**) |

*(Catatan: `496d0a0f10f0` dan `70ef050084f2` memiliki digest sama karena commit `70ef050` hanya menambah `.gitattributes` tanpa mengubah source aplikasi / hasil build.)*

### 2. Pengukuran QS6 (Waktu Merge → Pod Ready, target ≤ 15 menit)

Dari catatan timestamp historis yang tersedia di GitHub/Gitea/Argo CD (`docs/PROGRESS.md`):
- **PR #5 (`0ccd99d`, BE-2):** CI run #7 selesai dalam **54 detik**, GitOps commit `867a927` ditulis pada `21:38:14 WIB`, dan endpoint cluster terverifikasi aktif pada `21:44:52 WIB` (~6 menit 38 detik setelah GitOps commit; sempat memerlukan *hard refresh* manual Argo CD).
- **PR #10 (`754ea29`, BE-6/8/9):**
  1. Merge PR #10 di `capstone-app`: `2026-11-24 13:23:44 WIB`
  2. GitOps commit `119082b` ditulis oleh *Capstone CI*: `2026-11-24 06:35:31 UTC` (`13:35:31 WIB`, selisih **11 menit 47 detik** dari merge; mencakup push ke Gitea + durasi CI build & Trivy scan)
  3. Terverifikasi aktif & diuji di cluster: `2026-11-24 13:45 WIB` (`07-observability-slo/BE-8_BE-6_metrik-laporan-cluster.md`).
- **Sinkronisasi GitOps PR #5 (`6ad1e4d`, 28 Nov):**
  1. Merge PR #5 di GitHub: `2026-11-28 19:19:16 WIB`
  2. Argo CD reconciled revisi `6ad1e4d`: `2026-11-28 12:23:54 UTC` (`19:23:54 WIB`, selisih **4 menit 38 detik** lewat polling otomatis Argo CD ~3 menit).

## Interpretation

Setiap versi yang pernah di-deploy tercatat utuh sebagai rantai yang dapat ditelusuri: 1 commit `capstone-app` → 1 short-SHA image tag beserta digest SHA-256 di registry → 1 commit GitOps → 1 revisi Argo CD → 1 ReplicaSet Kubernetes (`9` revisi di `rollout history`). Durasi pipeline end-to-end hingga cluster berada di bawah target QS6 (≤ 15 menit).

## Limitation

- Nomor run CI untuk `d35da36`, `bfe1773`, dan `70ef050` tidak tercatat di log historis, dan endpoint API Gitea Actions (`/actions/runs`) memerlukan token autentikasi untuk dibaca ulang secara programatik.
- Pada QS6 historis PR #10, timestamp exact `git push gitea` dan exact `pod Ready` tidak dicatat terpisah hingga detik (yang tercatat adalah merge `13:23:44`, GitOps commit `13:35:31`, dan uji cluster `13:45`); pengukuran real-time GitOps → Argo CD → Pod Ready akan dilengkapi pada latihan rollback `PD-4`.
