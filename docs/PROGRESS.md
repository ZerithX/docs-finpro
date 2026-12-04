# CampusDesk — Log Progres per Task dan Milestone

**Tujuan:** satu tempat untuk melihat apa yang sudah dikerjakan, oleh siapa, dengan bukti apa, dan apa yang masih terbuka.
**Sumber scope dan jadwal:** `docs/prd/` (status per ID: `docs/prd/00-INDEX.md`). `docs/PRD_CampusDesk.md` hanya acuan desain. Kalau berbeda, Guideline > `docs/prd/` > PRD tim. Status di sini yang paling baru.
**Aturan isi:** setiap entri mencatat tanggal (WIB), owner, apa yang berubah, bukti (commit/file/output), dan yang **belum diverifikasi**. Jangan menulis hasil yang tidak benar-benar dijalankan.
**Catatan 28 Nov:** `TASKS_*`, `HANDOFF_B_Platform.md`, `HANDOFF_Radya_Platform_v1_OLD.md`, dan `BRIEF_C_M5_Observability.md` dipindah ke `docs/archive/`. Entri lama di bawah tetap menyebut lokasi aslinya.

Legenda: ✅ selesai · 🟡 sebagian · ⬜ belum ada bukti di repo · ⏳ menunggu pihak lain

---

## Status milestone (per 28 Nov)

Target mengikuti `docs/prd/` (23 Nov). Sejak 24 Nov belum ada commit baru di ketiga repo.

| Milestone | Target | Owner | Status | Catatan singkat |
|---|---|---|---|---|
| Lab & walking skeleton (minggu 1) | 3 Nov | Radya | ✅ | Skeleton terdeploy via CI + Argo CD (`6aa3092` → GitOps `c8162ce`) |
| M0 Case Proposal | 5 Nov | C | 🟡 | `proposal.md` ada; `approval.md` masih PENDING (FD-1) |
| M1 Architecture | 13 Nov | Semua | 🟡 | ADR-001 dan 012 *Diterima*; B (006–008, 010, 011, 013) draf menunggu review; C (002–004, 015) masih menunggu owner; `boundaries.md` draf |
| M2 Application MVP | freeze Kam 26 Nov | Radya | 🟡 | BE-1–BE-10 selesai & terbukti di cluster (2 Des: seed BE-9, persistensi hapus pod, ADR 005/009/014 Diterima). Sisa lintas area: matriks C (SEC-2) dan ADR-004 (C) |
| M3 Cloud-Native Platform | Jum 27 Nov | B | 🟡 | PD-1 ✅; PD-2 ada 7 file (lab lokal B, belum lab resmi) |
| M4 Delivery Automation | Jum 27 Nov | B | 🟡 | CI → GitOps → Argo CD dev terbukti berulang; PD-6 ✅; PD-3, PD-4, PD-7 belum; staging/prod dipotong (gitops PR #4). GitHub dan Gitea gitops disatukan 28 Nov (gitops PR #5) |
| M5 Operations & SLO | Jum 27 Nov | C | 🟡 | Metrik BE-8 dan skrip observasi ada; OPS-1, OPS-2, OPS-3 belum |
| M6 Security | Jum 27 Nov | C | 🟡 | SEC-1 sebagian (PR #5 docs); tes authz BE-7 ada; SEC-2–SEC-7 belum |
| M7 Reliability & Recovery | Kam 26 Nov | B (REL) | ✅ | REL-1–REL-5 selesai & terbukti di cluster (2 Des): hapus pod 8,3s; drift Argo CD ~1–2s; DB mati 13,92s/pulih 5,41s; backup+restore validasi identik 100% (RTO 2,08s) |
| M8 Capacity & FinOps | Sab 28 Nov | C (+ B) | ⬜ | CAP-1–CAP-5 belum ada bukti |
| FINAL Demo & Defense | 1–2 Des | Semua | ⬜ | Gladi 1 dijadwalkan Min 29 Nov |

---

## Log task (terbaru di atas)

### 2026-12-02 — REL-1 s.d. REL-5 Reliability & Recovery (hapus pod, drift Argo CD, DB mati, backup-restore) · M7 · ✅

- **Owner:** Radya (dijalankan dan didokumentasikan bersama Antigravity, area M7).
- **REL-1 (hapus pod):** pod `capstone-app-64b8648bc9-7nhkh` dihapus (`22:27:37 WIB`); pod baru `rcj45` (`1/1 Running`, 0 restart) pulih dalam **8,3 detik**; `GET /api/units` dan `GET /api/tickets` (`usera`: 15 tiket) tetap utuh (`08-reliability-recovery/REL-1_hapus-pod.md`).
- **REL-2 (drift → self-heal Argo CD):** `kubectl scale --replicas=3` (`22:30:59 WIB`) langsung terdeteksi dan dikembalikan Argo CD (`selfHeal=true`, revisi `6ad1e4d`) ke `1` replica dalam **~1–2 detik** (`08-reliability-recovery/REL-2_drift-self-heal.md`).
- **REL-3 (DB mati):** `docker stop capstone-postgres` (`22:36:03 WIB`) → readiness turun (`0/1`, `/q/health/ready` 503, `/api/units` 503) dalam **13,92 detik**; Prometheus `up=0` dalam < 1 menit (QS7); `docker start` → pulih **5,41 detik**, **0 restart** (`08-reliability-recovery/REL-3_db-mati.md`).
- **REL-4 & REL-5 (backup → restore → validasi):** `backup-postgres.ps1` membuat `capstone-20261202-223718.dump` (17.200 B). `restore-postgres-validation.ps1` gagal karena posisi `param(...)` setelah dot-sourcing (dicatat sebagai temuan); restore dijalankan via `restore-postgres-validation.sh` (Git Bash) ke `capstone_restore_validation` dalam **2,08 detik** (RTO). Hasil query 4 tabel identik 100% (`units`: 2, `sla_policy`: 4, `tickets`: 27, `audit_log`: 43) (`08-reliability-recovery/REL-4_restore-validasi.md`).
- **Belum:** belum di-commit/push (menunggu instruksi user); screenshot UI Argo CD saat *OutOfSync* tidak sempat diambil karena self-heal ~1 detik.

### 2026-12-02 — BE-9 seed cluster, bukti persistensi hapus pod, dan BE-10 finalisasi ADR backend · M2/M1 · ✅

- **Owner:** Radya (dijalankan dan didokumentasikan bersama Antigravity).
- **BE-9 (seed DB cluster `capstone`):**
  - Menjalankan `npm run db:seed:dev` dua kali ke `jdbc:postgresql://localhost:5432/capstone` dengan `SEED_CONFIRM=capstone` (kredensial dibaca dari ConfigMap/Secret cluster tanpa dicetak).
  - Run 1: `20 tiket demo dibuat di capstone` (10 per unit, 4 breach per unit). Run 2: `Data demo sudah ada di capstone; tidak ada perubahan` (idempotent).
  - Verifikasi 3 lapisan cocok 100%: DB (`tenant-a` 15 total / 10 demo, `tenant-b` 12 total / 10 demo), API (`usera` 15, `userb` 12, `appadmin` 27; `GET /api/reports/sla` breach 8 dan 5), dan `/q/metrics` (`campusdesk_sla_breached_tickets` = 8 dan 5).
  - Bukti: `03-application-data/BE-9_seed-cluster.md`.
- **Outcome M2 #4 (data bertahan setelah pod dihapus):**
  - Menghapus pod `capstone-app-64b8648bc9-9g75l`; ReplicaSet membuat pod baru `capstone-app-64b8648bc9-7nhkh` (`1/1 Running`, 0 restart) dalam **7,91 detik**.
  - `/q/health/ready` 200 UP; `GET /api/tickets` (`appadmin`) tetap **27 tiket** dan laporan SLA identik.
  - Bukti: `03-application-data/M2_persistensi-hapus-pod.md`.
- **BE-10 (finalisasi ADR backend):**
  - `ADR-005` diperbarui dengan bukti CI run 13 & cluster → *Diterima*.
  - `ADR-009` (SLA 24x7) dan `ADR-014` (substitusi TypeScript) diubah ke *Diterima* (konfirmasi Radya: dosen fokus ke aspek cloud dan membebaskan bahasa pemrograman serta detail domain).
  - Kelima ADR backend (`001`, `005`, `009`, `012`, `014`) kini berstatus *Diterima*.
- **Belum:** belum di-commit/push (menunggu instruksi user); `BE-5` (kesesuaian `ADR-004`) dan `BE-7` (matriks `SEC-2`) masih menunggu area keamanan (C).

### 2026-11-28 — Sinkronisasi `helpdesk-gitops` GitHub dan Gitea · M4 (pendukung PD-3, PD-6) · ✅

- **Owner:** Radya (perintah dijalankan Radya mengikuti panduan Claude Code; verifikasi akhir oleh Claude Code). Repo `capstone-gitops`.
- **Masalah:** sejak 24 Nov `main` bercabang. Gitea (dibaca Argo CD) punya 3 commit CI yang tidak ada di GitHub: `6d59b60`, `fcb037b`, `119082b` (tag dev `754ea29d6a46`). GitHub punya PR #2 (overlay staging/prod), PR #3 (`.gitattributes`), dan PR #4 (revert PR #2), dengan tag dev masih `74e4beb9c509`. Push paksa GitHub → Gitea akan menurunkan app ke versi tanpa BE-5–BE-9.
- **Metode:**
  1. `git fetch` kedua remote, lalu `git log origin/main..gitea/main` dan sebaliknya.
  2. Branch `fix/sync-gitea-github` dari `origin/main`, lalu `git merge --no-ff gitea/main` (`e7e9440`, 19:14:12 WIB). Merge bersih; hanya `newTag` di `overlays/dev/kustomization.yaml` yang berubah.
  3. Validasi sebelum push: `kubectl kustomize overlays/dev` → image `754ea29d6a46`; `overlays/` hanya `dev/`; `.gitattributes` ada; `git log HEAD..gitea/main` kosong.
  4. GitHub PR #5 di-merge sebagai merge commit `6ad1e4d` (19:19:16 WIB), lalu push biasa (tanpa `--force`) ke Gitea.
- **Observasi (diperiksa 19:26 WIB):**
  - `main` GitHub = `main` Gitea = `6ad1e4d` (`git ls-remote gitea`); `git rev-list gitea/main..origin/main` = 0.
  - Argo CD `capstone-app`: Synced, Healthy, revisi `6ad1e4d` (reconciled 12:23:54 UTC = 19:23:54 WIB).
  - Deployment `capstone` tetap `registry:5000/student/capstone-app:754ea29d6a46`. ReplicaSet terbaru masih `capstone-app-64b8648bc9` dari 24 Nov, jadi tidak ada rollout baru.
  - `curl http://capstone.localhost:8088/q/health/ready` → 200; `/api/units` tanpa token → 401.
  - Push pertama ke Gitea (sebelum PR di-merge) ditolak `non-fast-forward`. Penolakan ini mencegah commit CI hilang.
- **Interpretasi:** riwayat kedua remote sekarang sama, tanpa commit yang hilang dan tanpa perubahan versi app. PD-6 (`.gitattributes`) kini juga sampai ke Gitea.
- **Koreksi fakta:** namespace lab adalah `capstone` dan host `capstone.localhost`. `campusdesk-dev` dan `dev.capstone.localhost` hanya ada di overlay PR #2 yang sudah di-revert.
- **Limitasi:** ini bukan bukti PD-3 secara utuh (tabel traceability commit → image → GitOps → Argo CD belum ditulis). Belum ada aturan tertulis yang mencegah cabang lagi; usulan: setiap PR GitOps di GitHub dimulai dari `gitea/main` terbaru, dicatat di ADR-007 (B).

### 2026-11-28 — Perapihan dokumen kerja (FD-3 bagian `docs/`) · FINAL · 🟡 (branch lokal, belum PR)

- **Owner:** Radya (dikerjakan Claude Code, perlu direview Radya). Branch `docs/rapikan-docs` dari `origin/main` `ea8310c`.
- **Perubahan:**
  - `git mv` ke `docs/archive/`: `TASKS_M2-M5.md`, `TASKS_M6-M8.md`, kedua PDF, `HANDOFF_B_Platform.md`, `HANDOFF_Radya_Platform_v1_OLD.md`, `BRIEF_C_M5_Observability.md`, plus `archive/README.md`. Isi tidak diubah.
  - `docs/README.md` baru (peta dan urutan baca dokumen); rujukan di `AGENTS.md`, `PRD_CampusDesk.md`, `HANDOFF_Radya_Backend.md`, PRD 00/02/04 diarahkan ke lokasi baru.
  - `docs/prd/00-INDEX.md`: tabel **Status per ID** (BE-1 s.d. FD-8). PRD 01 §2 diberi catatan bahwa tabel 23 Nov sudah usang.
  - Status milestone dan tabel pekerjaan terbuka di file ini diperbarui; `source/README.md` ke versi `754ea29`; indeks ADR disamakan dengan status di file ADR (B: "menunggu review"; ADR-011 diberi catatan staging/prod dipotong).
  - `docs/01-backend/be-1keycloak.png` → `06-security/BE-1_keycloak-token-asli.png` (evidence, bukan dokumen kerja); `milestone_p13/README.md` berisi tujuan pemindahan per FD-3.
- **Metode:** status diambil dari isi repo dan log ini, bukan dari cluster. Lab mati (Gitea `127.0.0.1:3001` tidak terjangkau), jadi **tidak ada yang diverifikasi ulang di cluster**.
- **Temuan yang belum ditindaklanjuti (di luar docs):**
  - `helpdesk-gitops`: `gitea/main` (ref terakhir: 3 commit `deploy:` sampai `754ea29d6a46`) dan GitHub `main` (`d226e99`, tag dev `74e4beb9c509`) bercabang. Push paksa GitHub → Gitea akan menurunkan versi app di cluster. Perlu merge `gitea/main` ke `main` saat lab menyala.
  - Repo root dan `capstone-gitops` lokal tertinggal dari GitHub; branch lokal yang sudah di-merge dan 2 worktree lama belum dibersihkan.
  - Skrip `demo-04.sh`, `demo-m3-m4.sh`, `show-commands.sh`, perubahan README-nya, 5 output `11-demo-defense/checks/`, `image.png`, dan 2 screenshot `milestone_p13/` belum di-commit.

### 2026-11-24 — BE-6 laporan SLA, BE-8 metrik bisnis, BE-9 seed demo, BE-10 revisi ADR · M2/M5/M1 · 🟡 (BE-6 dan BE-8 terbukti di cluster; BE-9 lokal; BE-10 sebagian)

- **Owner:** Radya (kode ditulis Claude Code, perlu direview Radya). PR #10 → `main` `754ea29`; CI run 13 sukses → GitOps `119082b` → Argo CD Synced/Healthy → image `754ea29d6a46`.
- **BE-6:** `GET /api/reports/sla`, `slaSummary` di repository tiket (scope wajib), jam disuntikkan lewat `createApp({ now })`.
- **BE-8:** counter `campusdesk_tickets_created_total` dan gauge `campusdesk_sla_breached_tickets`. Query gauge dibatasi 2 detik; DB mati tidak mematikan `/q/metrics`.
- **Bug lama ditemukan dan diperbaiki:** tanpa `pool.on('error')`, koneksi idle yang diputus Postgres mematikan proses Node (direproduksi di DB tes). Berpengaruh ke REL-3.
- **BE-9:** `npm run db:seed:dev` (20 tiket, idempotent, DB cluster ditolak tanpa `SEED_CONFIRM`).
- **BE-10:** isi ADR 001, 005, 012 disesuaikan dengan implementasi; ADR 001 dan 012 *Diterima* atas konfirmasi owner. **Keputusan Radya 24 Nov:** backend tidak menunggu review B/C (menyimpang dari PRD 01 BE-10). ADR-005 menunggu bukti CI/cluster; ADR-009 dan ADR-014 menunggu dosen.
- **Bukti lokal (13:12–13:16 WIB):** typecheck dan build lolos; `npm test` 166/166; uji mutasi 11/11 terdeteksi. Di `campusdesk_local` dengan token Keycloak asli: user hanya unitnya, appadmin dua unit, operator 403, anonim 401; gauge breach 4 per unit.
- **Keputusan:** persentase SLA dihitung dari tiket yang sudah direspons atau lewat tenggat; tepat di tenggat = sesuai SLA; operator tidak melihat laporan (kontrak PRD 01 §6).
- **Bukti cluster (13:45–13:46 WIB):** `07-observability-slo/BE-8_BE-6_metrik-laporan-cluster.md`.
- **Belum:** panel OPS-3 (C), seed di DB cluster, filter periode `from/to` dan breach penyelesaian (tidak diminta PRD 01).

### 2026-11-24 — Skrip observasi curl → Prometheus → Grafana · M5 (pendukung OPS-1) · 🟡 (bagian Grafana SKIP)

- **Owner:** Radya (skrip ditulis Claude Code, perlu direview C sebagai owner M5).
- **Perubahan:** `scripts/milestone-checks/observe-07.sh` + bagian README-nya.
- **Hasil (13:02 WIB, image `496d0a0f10f0`):** 13 PASS, 0 FAIL, 1 SKIP. 126 request GET (90×200, 30×401, 6×404) tercatat persis di counter aplikasi dan terdeteksi Prometheus 8 detik setelah request terakhir. Non-5xx 100%, p95 6,65 ms, RSS 93,35 MiB.
- **Bukti:** `07-observability-slo/observations/observe-20261124-130215.txt`. Jalur gagal (Prometheus mati, alamat aplikasi salah) diuji dan berakhir FAIL.
- **Belum diverifikasi:** dasbor dan datasource lewat Grafana (login `admin`/`admin` ditolak 401; password di volume kemungkinan sudah diganti). 5xx/QS7 tidak diuji (REL-3). OPS-1 dan OPS-2 tetap belum selesai.

### 2026-11-23 — BE-5 alur status + audit dan BE-7 tes negatif · M2/M6 · 🟡 (terbukti di CI dan cluster; pemeriksaan matriks oleh C belum)

- **Owner:** Radya (kode ditulis Claude Code, perlu direview Radya + B; matriks diperiksa C). PR #8 (`eae9ed5`) dan PR #9 (`05ab462`) → `main` `496d0a0`.
- **BE-5:** `ticket.transitions.ts` (konstanta `TRANSITIONS`), `ticket.workflow.ts` (404 → 403 → 409, satu transaksi dengan audit), `POST /api/tickets/{id}/assign` dan `/status`. UPDATE memeriksa status lama sehingga dua request bersamaan tidak sama-sama menang.
- **BE-7:** `test/authz-matrix.test.ts`, satu tes per sel matriks (14 tes).
- **Bukti lokal:** typecheck dan build lolos; `npm test` 149/149, diulang 3 kali. Uji mutasi 9/9 terdeteksi (putaran pertama 7/9; dua tes lalu diperkuat). Satu tes BE-4 diperbaiki karena bergantung pada isi DB tes.
- **Keputusan:** hanya aksi operator yang berhasil masuk `audit_log`; pembacaan dan aksi pelapor tidak. `admin` tidak boleh assign/ubah status (kontrak PRD 01 §6). OPEN → ASSIGNED hanya lewat `/assign`. Tidak ada reopen. Kesesuaian dengan ADR-004 perlu dikonfirmasi C.
- **Limitasi:** pelapor dikenali dari `preferred_username` + unit, bukan `sub`.
- **Delivery dan bukti:** CI run 11 sukses (2m21s, 149/149) → GitOps `6d59b60` → Argo CD Synced/Healthy → image `496d0a0f10f0`. Uji cluster 23:21:00 WIB: 22 kasus sesuai, `audit_log` 7 baris: `06-security/BE-5_BE-7_alur-authz.md`.
- **Trivy run 11 (info SEC-3):** image Alpine 0; paket Node 6 HIGH, 0 CRITICAL (`brace-expansion` 5.0.9: 2, `undici` 6.28.0: 4).
- **Belum diverifikasi:** review anggota lain PR #8/#9 (di-merge sebelum CI PR terlihat selesai), matriks oleh C, kesesuaian ADR-004.

### 2026-11-23 — BE-3 migrasi tiket + BE-4 tiket dan filter tenant · M2 · ✅ (review anggota lain belum diverifikasi)

- **Owner:** Radya (kode ditulis Claude Code, perlu direview Radya + B). PR #6 (`d426ae3`) dan PR #7 (`0b62348`) → `main` `74e4beb`. Dua ID dikerjakan dalam satu sesi atas permintaan Radya; commit/PR tetap terpisah.
- **BE-3:** `drizzle/0002_tickets.sql` (`tickets`, `audit_log`, enum kategori/status, index `(unit_id, status)`, CHECK urutan tenggat). Migrasi 0000/0001 tidak berubah.
- **BE-4:** modul `src/modules/ticket/`; `POST /api/tickets`, `GET /api/tickets`, `GET /api/tickets/{id}`. Semua pembacaan tiket lewat satu fungsi (`selectTickets`) yang mewajibkan `TenantScope`.
- **Bukti lokal:** BE-3 saja `npm test` 47/47; BE-3 + BE-4 84/84; typecheck dan build lolos. Uji mutasi (filter tenant dibuang): 6 tes gagal, lalu dipulihkan.
- **Keputusan kecil:** Content-Type selain JSON → 415 (bawaan library); field tak dikenal di body dibuang; id bukan bilangan positif → 400. Kolom `version` (handoff) tidak dibuat karena tidak ada di PRD 01.
- **Terbuka:** audit untuk *pembacaan* lintas tenant oleh operator/admin ada di PRD tim M2-3 tetapi tidak di PRD 01 (BE-5 hanya aksi); daftar tiket belum berhalaman (relevan untuk CAP-1).
- **Delivery dan bukti cluster (22:09:42 WIB):** CI run 10 sukses (1m39s) → GitOps `ebf661a` → Argo CD Synced/Healthy → image `74e4beb9c509`. Migrasi 0002 tercatat di DB; semua kasus uji token asli sesuai: `03-application-data/BE-3_BE-4_tiket-cluster.md`.

### 2026-11-23 — PD-1 ConfigMap OIDC · M3 · ✅

- **Owner:** Radya (diambil alih dari B karena B belum siap; PRD 02 mengizinkan "atau Radya bila B belum siap"). Branch `ops/oidc-config` di `capstone-gitops` dari `17d1dea`.
- **Perubahan:** `base/configmap.yaml`: `OIDC_ISSUER` `host.k3d.internal:8081` → `http://keycloak:8080/realms/capstone`; tambah `OIDC_TOKEN_ISSUER=http://localhost:8081/realms/capstone` (ADR-012). Deployment memakai `envFrom`, jadi tidak perlu diubah.
- **Validasi lokal:** `kubectl kustomize overlays/dev` exit 0; ConfigMap hasil render memuat kedua nilai.
- **Keputusan urutan:** PD-1 di-merge **sebelum** BE-2. App lama (`bfe1773`) tidak membaca variabel OIDC, jadi PD-1 aman sendirian; sebaliknya BE-2 tanpa PD-1 membuat semua `/api/*` 401.
- **Bukti cluster:** commit `b5e0249` → merge Gitea PR #2 `da85b12` (23 Nov 15:02:46 WIB) → Argo CD Synced/Healthy di `da85b12`; ConfigMap dan env pod memuat kedua nilai (dicek 21:12 WIB). Uji dari pod sebelum merge: JWKS `keycloak:8080` → 200 (2 kunci), `host.k3d.internal:8081` → ECONNREFUSED.
- **Observasi:** setelah lab dinyalakan ulang, pod sempat CrashLoopBackOff (`getaddrinfo EAI_AGAIN postgres`) lalu pulih sendiri; `GET /api/units` kembali 200 pada 21:12 WIB. Akar masalah DNS belum ditelusuri.

### 2026-11-23 — BE-2 auth + TenantContext · M2 · 🟡 (terbukti di cluster; ADR-012 belum Diterima)

- **Owner:** Radya (kode ditulis Claude Code, perlu direview Radya + B). Branch `feat/auth` di `capstone-app` dari `bfe1773`, commit `9d455cd`, `d96b793`, `23c8355`, sudah di-merge (PR #5).
- **Perubahan:** dependensi `jose` 6.2.18; modul `src/modules/auth/` (`token-verifier.ts`, `auth.middleware.ts`, `auth.context.ts`); `loadOidcConfig` (`OIDC_ISSUER`, `OIDC_TOKEN_ISSUER`, `OIDC_CLIENT_ID`); `requireAuth` di `/api/*`; `/q/*` tetap terbuka; skema `bearerAuth` di OpenAPI; `listUnits` difilter lewat `TenantScope` di query.
- **Verifikasi token:** tanda tangan RS256 (JWKS), `iss`, `exp`, `sub` wajib, `azp === capstone-app`, `typ === Bearer` (ID token ditolak). Role hanya dari `realm_access.roles`; tenant dari tepat satu grup `/tenant-*` yang cocok dengan `units.code`.
- **Bukti lokal (23 Nov ±04:58 WIB):** `npm run typecheck` lolos; `npm test` **38/38** (sebelumnya 12) dengan kunci lokal `jose`. Uji mutasi: filter tenant dibuang → 2 tes gagal (tes bermakna). Server lokal + token Keycloak asli: tanpa token 401; `usera` → `[tenant-a]`; `userb` → `[tenant-b]`; `operator`/`appadmin` → 2 unit; token dari `127.0.0.1:8081` → 401 (`unexpected "iss" claim value`, membuktikan risiko ADR-012).
- **Audit:** `npm audit --omit=dev` 0 vulnerability; 4 moderate di dev dependency `esbuild` (sudah ada sebelumnya, tidak masuk image) → info untuk C.
- **Delivery:** GitHub PR #5 → `0ccd99d` → CI run 7 (gagal terputus saat Docker bermasalah, diulang: sukses 54 detik) → GitOps `867a927` (21:38:14 WIB) → Argo CD Synced/Healthy setelah hard refresh manual → image `0ccd99d22fab`.
- **Bukti cluster (21:44:52 WIB):** `03-application-data/BE-2_auth-cluster.md`: tanpa token 401; `usera`/`userb` hanya unitnya; `operator`/`appadmin` 2 unit; token dari `127.0.0.1` 401.
- **Belum:** ADR-012 → *Diterima* (review B/C lewat PR, BE-10); review anggota lain untuk PR #5 belum diverifikasi.
- **Catatan:** PD-1 sudah di-merge lebih dulu, jadi tidak ada jeda 401 akibat konfigurasi.

### 2026-11-23 — BE-1 mapper grup Keycloak · M2 · ✅

- **Owner:** Radya (perintah dijalankan Claude Code, dijelaskan per langkah).
- **Perubahan (Keycloak `capstone`, bukan repo):** protocol mapper `groups` (Group Membership, full path, access/ID/userinfo token) di client `capstone-app`; profil `usera`, `userb`, `operator`, `appadmin` diisi email `<user>@campusdesk.local` + nama + `emailVerified=true`. Grup tidak diubah (sudah benar).
- **Observasi:** token `usera` dari `localhost:8081` (iat 2026-11-23 04:37:11 WIB) berisi `"groups": ["/tenant-a"]`, `realm_access.roles: ["user"]`, `iss=http://localhost:8081/realms/capstone`, `azp=capstone-app`.
- **Temuan lab (nomor T menyusul):** user hasil import realm dosen ditolak `Account is not fully set up` karena Keycloak 26 mewajibkan email/nama. Juga: `up-core.ps1` perlu `pwsh -ExecutionPolicy Bypass` di laptop Radya.
- **Bukti:** `06-security/BE-1_keycloak-groups-mapper.md`, screenshot `06-security/BE-1_usera-token-decoded.png`.
- **Belum:** perubahan hilang jika realm di-import ulang sampai C mengekspor realm (SEC-1); token `userb`/`operator`/`appadmin` belum di-decode.

### 2026-11-17 — R3 sebagian di-merge dan ter-deploy: `sla_policy` · M2/M4 · ✅

- **Owner:** Radya. PR GitHub #4 `feat/sla-policy` → merge `bfe1773`.
- **Rantai delivery (bukti traceability kedua):** `main` GitHub → `git push gitea main` → CI Gitea hijau → commit GitOps `17d1dea` "deploy: capstone-app bfe17734cc8c" oleh *Capstone CI* (03:33 UTC = 10:33 WIB) → Argo CD `Synced` di revisi `17d1dea`, `Healthy` → Deployment image `registry:5000/student/capstone-app:bfe17734cc8c` → ReplicaSet baru `capstone-app-85fc6d899c` (1/1 Ready). ReplicaSet lama (`5bf4449848` = d35da36, `5647f98fb6` = 6aa3092, `77d974b8b5` = initial) tersisa dengan 0 replica untuk rollback.
- **Observasi:** `curl http://capstone.localhost:8088/api/sla-policies` → 4 prioritas: KRITIS 30/240, TINGGI 60/480, SEDANG 240/1440, RENDAH 480/4320 (menit). Ini juga membuktikan migrasi `drizzle/0001_sla_policy.sql` berjalan di DB `capstone` cluster.
- **Catatan:** Argo CD menerapkan perubahan lewat polling (±3 menit); `refresh=hard` hanya mempercepat. `git status` di `capstone-gitops` sempat menunjukkan `overlays/dev/kustomization.yaml` berubah karena CRLF (`core.autocrlf`), isi sama; tidak di-commit.
- **Belum dicatat:** nomor run CI dan jumlah tes di run itu; waktu merge → Running (QS6); screenshot Swagger `/api/sla-policies` untuk `03-application-data/`. Endpoint masih tanpa auth sampai R2.

### 2026-11-13 — File ADR 001–013 dan 015 dibuat · M1 · 🟡

- **Owner:** Radya (file ditulis Claude, direview Radya). Pembagian owner mengikuti `docs/TASKS_M2-M5.md` (R8, B5, C3, C4).
- **Perubahan:** `10-decisions-adr/`: 14 file ADR baru + indeks `README.md` (link, status, alur PR).
  - ADR milik Radya (001, 005, 009, 012): draf lengkap, status *Diusulkan*.
  - ADR milik B (006, 007, 008, 010, 011, 013) dan C (002, 003, 004, 015): bagian *Konteks* berisi fakta dari PRD/PROGRESS/Rencana Kerja/proposal + pertanyaan pemandu; *Keputusan/Alternatif/Konsekuensi* sengaja dikosongkan untuk ditulis owner lewat PR (kontribusi tercatat, siap defense).
- **Keputusan kecil:** ADR-013 juga mencatat perubahan `prometheus.yml` (T2), bukan hanya T8–T10.
- **Belum diverifikasi:** ADR-012 belum diuji di cluster (butuh R2); ADR-009 dan ADR-014 menunggu jawaban dosen. Folder `campusdesk/` belum di Git (item terbuka #3).

### 2026-11-10 — R3 (sebagian): tabel `sla_policy` + endpoint baca · M2 · 🟡 (belum di-commit)

- **Owner:** Radya (file ditulis Claude Code, direview dan di-commit Radya). Branch `feat/sla-policy` dari `d35da36`.
- **Perubahan:**
  - enum `ticket_priority` (KRITIS/TINGGI/SEDANG/RENDAH, dipakai juga tabel tiket nanti);
  - tabel `sla_policy` dengan CHECK `response_minutes > 0` dan `resolve_minutes >= response_minutes`;
  - migrasi `drizzle/0001_sla_policy.sql` + seed 30/240, 60/480, 240/1440, 480/4320 (rencana §1.1, masih [USUL]);
  - `GET /api/sla-policies` dan `GET /api/sla-policies/{priority}`;
  - format error bersama `src/common/errors.ts` (400 `VALIDATION_ERROR`, 404 `NOT_FOUND`).
- **Bukti (lokal, 10 Nov):** `npm run typecheck` lolos; `npm test` 12/12 lulus (5 tes baru, termasuk 400 untuk `SUPER` dan `kritis`); server lokal: list 4 prioritas, `TINGGI` → 200, `SUPER` → 400.
- **Keputusan kecil:** prioritas tidak dikenal → **400** (validasi input; Swagger menampilkan pilihan valid), bukan 404. 404 hanya untuk prioritas valid yang belum punya baris.
- **Belum diverifikasi:** migrasi 0001 di DB cluster `capstone` (berjalan otomatis saat deploy); CI dan Argo CD. Endpoint masih tanpa auth (data referensi lintas tenant); setelah R2 wajib login, `PUT` khusus admin.

### 2026-11-10 — Infra observability M5: Prometheus target + dasbor Grafana · M5 · 🟡 (menunggu PR GitOps)

- **Owner:** Radya (dibantu Claude Code), atas nama C4. Owner M5 tetap C; brief di `docs/BRIEF_C_M5_Observability.md`.
- **Masalah:** T2 terbukti. Target `host.docker.internal:8088` DOWN, 404. Header `Host` di Prometheus ditolak promtool.
- **Perubahan:**
  - repo GitOps (belum di-commit): `base/service-metrics.yaml` (NodePort 30081) + `kustomization.yaml`;
  - lab: `prometheus.yml` target `k3d-capstone-server-0:30081`, provisioning dasbor `grafana/provisioning/dashboards/` (salinan di `07-observability-slo/grafana/`).
- **Bukti:** `Final_Project/evidence-raw/12-up-observability.txt` (sebelum), `13-prometheus-target-up.txt` (UP dengan Service sementara, sudah dihapus); query panel: up = 1, 0,42 req/s, non-5xx 100%, p95 4,8 ms.
- **Temuan baru T11:** ingress k3d ter-publish di `0.0.0.0:8088` (bisa diakses dari jaringan lain). Diusulkan untuk M6 (C).
- **Belum diverifikasi:** target UP permanen setelah PR GitOps di-merge dan Argo sync; screenshot dasbor.

### 2026-11-10 — Migrasi aplikasi ke TypeScript (Hono + Drizzle) · M2 · 🟡 (belum di-commit)

- **Owner:** Radya (file ditulis Claude Code, direview dan di-commit Radya). Keputusan: ADR-014 (draf).
- **Perubahan (branch `feat/migrate-typescript`, repo `capstone-app`):** Java/Maven dihapus; diganti `src/` TypeScript (Hono, `@hono/zod-openapi`, Drizzle + `pg`, prom-client), migrasi `drizzle/0000_create_units.sql` (idempoten), tes Vitest, Dockerfile `node:24-alpine` multi-stage (user `node`), step Verify CI → `npm ci`/`typecheck`/`test`. Kontrak platform tetap: port 8080, `/q/health/*`, `/q/metrics`, env `DB_URL` (JDBC)/`DB_USER`/`DB_PASSWORD`, sehingga GitOps dan Prometheus tidak diubah.
- **Bukti (dijalankan 10 Nov):** `npm run typecheck` lolos; `npm test` 7/7 lulus (2 file, ~2,5 detik) terhadap `campusdesk_test`; `node dist/index.js` → `/api/units` 2 unit, `/q/health/ready` UP, Swagger 200, `/q/metrics` berisi metrik proses; `docker build` sukses (294 MB); container di `capstone-net` terhadap DB `capstone` lama (tabel dari Flyway) → 2 unit, tidak ada duplikasi seed, Drizzle menambah `drizzle.__drizzle_migrations`; proses berjalan sebagai user `node`.
- **Versi:** runner CI Node v24.22.1 / npm 11.12.1 (Alpine 3.24.2); lokal Node v22.19.0; hono 4.13, drizzle-orm 0.45, zod 4.6, vitest 5.1, typescript 7.0 (lihat `package-lock.json`).
- **Belum diverifikasi:** run CI di Gitea dengan step Verify Node; deploy lewat Argo CD; Trivy image Node; perilaku advisory lock saat replica 2 (B3). Proposal M0 perlu menyebut substitusi ini (sudah ditandai di `proposal.md` untuk C).

### 2026-11-10 — Struktur folder portofolio dibuat (B1 bagian file) · M0/M1 · 🟡 (belum di Git)

- **Owner:** Radya (dibantu Claude Code); B1 tetap milik B untuk bagian Git
- **Perubahan:** folder `02-architecture/` … `11-demo-defense/` dan `source/`, masing-masing dengan `README.md` (isi, milestone, owner); `10-decisions-adr/TEMPLATE.md` + daftar ADR 001–013; `README.md` root (tim, repo, peta portofolio, evidence standard); `source/README.md` (tautan `helpdesk-campus`/`helpdesk-gitops` + versi `6aa3092`/`c8162ce`); `.gitignore`. Isi `evidence/` dipindah ke `03-application-data/` dan `05-ci-cd-gitops/`, lalu folder `evidence/` dihapus. Rujukan `CampusDesk_Rencana_Kerja.md` di `CLAUDE.md`/`AGENTS.md` diarahkan ke `docs/` dan `../Final_Project`.
- **Belum dilakukan:** `git init`, commit, repo GitHub, undang tim (menunggu nama tim).

### 2026-11-10 — B1 diperbarui: repo portofolio sesuai Guideline §9.1 · M0/M1 · usulan

- **Owner:** Radya (dibantu Claude Code); pelaksana B1: B
- **Dasar:** Guideline §9.1 (*Recommended Evidence Portfolio Structure*) dan §15 (*Final Submission Structure*). Keduanya mengatur portofolio dan submission, bukan pembagian repo kerja.
- **Perubahan dokumen:** B1 di `HANDOFF_B_Platform.md` dan `TASKS_M2-M5.md` diganti: repo `campusdesk-docs` menjadi `cloud-capstone-<tim>` dengan folder `01-business/` … `11-demo-defense/` + `source/`, pemindahan `evidence/` lama ke folder bernomor, dan pemetaan ke §15 saat submission. Repo `capstone-app` dan `capstone-gitops` tetap terpisah (CI menulis tag ke repo GitOps; Argo CD membacanya). Repo `campusdesk-lab` dicatat sebagai opsi.
- **Terbuka:** nama tim; keputusan apakah `campusdesk-lab` dibuat.

### 2026-11-10 — Koreksi catatan issuer OIDC di dokumen · M2 · 🟡 (masih [CEK])

- **Owner:** Radya (dibantu Claude Code)
- **Masalah:** `HANDOFF_Radya_Backend.md` R2 poin 7 dan `TASKS_M2-M5.md` temuan 5 mengusulkan pod memakai `host.k3d.internal:8081` untuk discovery/JWKS. Ini bertentangan dengan uji 28 Okt (T10): dari pod, `host.k3d.internal` ditolak karena layanan lab hanya bind ke `127.0.0.1`, sedangkan `keycloak:8080` open.
- **Perubahan dokumen:** R2 poin 7 dan temuan 5 diganti dengan usulan `OIDC_ISSUER=http://keycloak:8080/realms/capstone` + `OIDC_TOKEN_ISSUER=http://localhost:8081/realms/capstone`; nilai usulan ditambahkan di `HANDOFF_B_Platform.md` B2; baris "Dari cluster" di `AGENTS.md` diperbarui. `HANDOFF_Radya_Platform_v1_OLD.md` sengaja tidak diubah (usang).
- **Belum diverifikasi:** konfigurasi ini belum dijalankan. Bukti yang dibutuhkan di R2: `curl` dengan token `usera` ke cluster mengembalikan 200 (bukan 401), lalu dicatat di ADR 012.

### 2026-11-10 — Perubahan peran (v2) · semua milestone

- **Keputusan:** B tidak bisa backend, jadi peran ditukar: **Radya = Application & Data** (termasuk fondasi auth/OIDC), **B = Platform & Delivery**, C tetap Security & Operations.
- **Perubahan dokumen:** `docs/TASKS_M2-M5.md` v2 (+ PDF), `docs/HANDOFF_Radya_Backend.md`, `docs/HANDOFF_B_Platform.md` (handoff lama diganti nama jadi `HANDOFF_Radya_Platform_v1_OLD.md`), peran di `01-business/proposal.md`, owner milestone di PRD, dan `AGENTS.md`.
- **Konsekuensi:** lab resmi tetap di laptop Radya; langkah B di cluster resmi dikerjakan berpasangan. B mereview PR backend sebagai bekal defense. Catat alasan perubahan ini di refleksi individual masing-masing.

### 2026-11-10 — Audit progres M2–M5 dan pembagian tugas · M0–M5 · ⚠️

- **Owner:** Radya (dibantu Claude)
- **Observasi:** tidak ada commit/PR/file kerja baru sejak 3 Nov. M0 belum dikirim (terlambat), M1 belum mulai (jatuh tempo 10 Nov), M2 masih skeleton, M3 ~60%, M4 ~40%, M5 belum mulai. Fix A1 ada di dua branch identik (`fix/ci-publish-on-push`, `fix/ci-publish-push`), belum di-merge. Commit B dan C = 0.
- **Keputusan:** pembagian tugas dan kalender M2–M5 di `docs/TASKS_M2-M5.md`. Jalur kritis: C1 (mapper Keycloak) → R3 (OIDC + TenantContext) → B2–B4. Feature freeze tetap 17 Nov.
- **Belum diverifikasi:** risiko issuer OIDC (`localhost:8081` vs `host.k3d.internal:8081`) belum diuji.

### 2026-11-03 — A1: CI tidak lagi publish pada pull request · M4 · 🟡 (menunggu PR)

- **Owner:** Radya (dibantu Claude Code)
- **Masalah:** `.gitea/workflows/ci.yml` dipicu `push` ke `main` **dan** `pull_request`, tapi step *Build, scan, publish, and update GitOps* tidak punya kondisi. PR yang belum di-merge tetap mem-push image dan menulis tag ke `overlays/dev`, sehingga kode yang belum direview bisa ter-deploy ke dev.
- **Perubahan:** step tersebut diberi `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`. PR sekarang hanya menjalankan verify.
- **Bukti:** commit `d8c8ba9` di branch `fix/ci-publish-on-push` (repo `capstone-app`). YAML diparse ulang dan kondisi terbaca di step yang benar.
- **Belum diverifikasi:** belum di-push. Perlu dibuktikan di Gitea: (1) run untuk PR berhenti setelah verify, (2) run setelah merge tetap build, push, dan update GitOps.
- **Langkah berikut:** push branch ke GitHub, buka PR, review oleh B atau C, merge, lalu `git push gitea main` dan catat kedua run CI di sini.

### 2026-11-03 — M0: draf proposal kasus · M0 · 🟡

- **Owner:** C (owner dokumen); draf disiapkan Radya dengan Claude Code
- **Perubahan:** `01-business/proposal.md` v0.1 (7 pertanyaan Guideline §5.1, perbedaan dengan Campus Services, justifikasi API-only, kriteria sukses numerik QS1–QS7 + SLO, scope, peran, risiko, pertanyaan untuk dosen) dan `01-business/approval.md` (template, status PENDING).
- **Keputusan:** dokumen evidence sementara di root `campusdesk/01-business/` (opsi A), dipindah ke repo `campusdesk-docs` saat repo itu dibuat.
- **Belum diverifikasi / terbuka:** nilai SLA dan pilihan 404 untuk akses lintas tenant masih [USUL]; bagian Masalah masih [ASUMSI]; nama/NIM B dan C belum diisi; folder root belum di bawah version control.
- **Langkah berikut:** C review dan edit → review Radya + B → kirim ke dosen (target 5 Nov) → isi `approval.md` dengan jawaban asli.

### 2026-11-03 — Audit kode dan proyek terhadap PRD · semua milestone

- **Owner:** Radya (dibantu Claude Code)
- **Metode:** membaca source `capstone-app`, manifest `capstone-gitops`, git log/status kedua repo, lalu menjalankan `./mvnw -B verify` (Docker Desktop aktif, Dev Services `postgres:17-alpine`).
- **Observasi:**
  - `./mvnw verify` → `BUILD SUCCESS`, 1 tes, 0 gagal, 1 menit 15 detik (selesai 14:48 WIB).
  - Working tree kedua repo bersih; masalah CRLF (H1 di PRD) tidak muncul karena `core.autocrlf=true`. `.gitattributes` tetap disarankan (M4-6).
  - `mvnw` tersimpan dengan mode executable `100755`.
  - Temuan baru: **A1** CI publish pada PR (diperbaiki, lihat entri di atas); **A2** readiness kemungkinan sudah mengecek DB lewat health check datasource bawaan Quarkus (perlu dibuktikan di M3/M7); **A3** semua commit masih oleh Radya; **A4** base image `eclipse-temurin:21-jre` belum di-pin.
  - Temuan PRD yang masih berlaku: H2 (README template), H3 (`.github/modernize/`), H5 (dependensi ORM ganda), belum ada OIDC, `namespace` masih hard-coded di base GitOps, `DB_URL` masih ke DB `capstone`, `OIDC_ISSUER` masih `host.k3d.internal`, file di `evidence/` belum memenuhi evidence standard.
- **Interpretasi:** fondasi platform kuat; kekurangan terbesar ada di dokumen (M0/M1) dan kontribusi anggota lain.
- **Limitasi:** tes hanya mencakup `GET /api/units`; belum ada uji auth, tenant, atau state machine.

### 2026-11-01 — Walking skeleton terdeploy lewat CI dan Argo CD · Minggu 1 / M3 / M4 · ✅

- **Owner:** Radya
- **Perubahan (repo `capstone-app`):**
  - `22458eb` feat: walking skeleton Quarkus (health, metrics, OpenAPI, Flyway V1 `units` dengan seed `tenant-a`/`tenant-b`, `GET /api/units`, 1 tes).
  - `8119bac` ops: Dockerfile, Java 21, DB tes CI (`campusdesk_test` via secret `TEST_DB_PW`).
  - `6aa3092` merge GitHub PR #1 (`feat/walking-skeleton`).
- **Hasil:** CI Gitea run #2 hijau (5m0s) dan commit GitOps `c8162ce` "deploy: capstone-app 6aa3092464c0" oleh *Capstone CI* (timestamp commit CI tercatat 14:50 dalam UTC, setara 21:50 WIB). `curl http://capstone.localhost:8088/api/units` mengembalikan 2 unit.
- **Bukti:** `05-ci-cd-gitops/Ci_ijo.png`, `05-ci-cd-gitops/commit_in_1st_week.png`, `03-application-data/api_test.txt` (dipindah dari `evidence/` pada 10 Nov).
- **Limitasi:** ketiga file bukti belum mencatat timestamp, versi, interpretasi, dan limitasi sesuai evidence standard; perlu dilengkapi.

### 2026-10-28 — DB_URL ke service `postgres` di `capstone-net` · M3 · ✅ (ADR 010 belum ditulis)

- **Owner:** Radya
- **Masalah:** configmap template memakai `host.k3d.internal`, padahal Postgres hanya bind ke `127.0.0.1`, sehingga koneksi dari pod ditolak (temuan T10).
- **Perubahan:** `ee56797` fix(configmap) → merge Gitea PR #1 `f7310f3` di repo `capstone-gitops`. `DB_URL` = `jdbc:postgresql://postgres:5432/capstone`.
- **Terbuka:** catat sebagai ADR 010 di M1 karena menyimpang dari template dosen.

### 2026-10-28 — Lab dosen dinyalakan dan diperbaiki · Minggu 1 · ✅

- **Owner:** Radya
- **Langkah:** `doctor` → `up-core` → `bootstrap-gitea` → `start-runner` → `create-cluster` → `smoke-test` → `bootstrap-project` → `install-argocd`.
- **Versi (2026-10-28 12:59 WIB):** Docker 29.5.3, k3d 5.9.0, k3s v1.35.5+k3s1, kubectl client 1.34.1, Gitea 28.2.0, runner 5.1.1, Postgres 17-alpine, Keycloak 26.8.1.
- **Perbaikan pada paket dosen** (detail di `Final_Project/CampusDesk_Rencana_Kerja.md` §4):
  - **T8:** fungsi `Compose` di `scripts/_common.ps1` membuat `-d` terbaca sebagai `-Debug`; diganti fungsi biasa yang meneruskan `@args`.
  - **T9:** Gitea tanpa `INSTALL_LOCK` menunggu wizard; ditambah `GITEA__security__INSTALL_LOCK: "true"`.
  - **T10:** `repoURL` Argo CD diubah ke `http://gitea:3000/...`.
- **Bukti:** `Final_Project/evidence-raw/01-doctor.txt` … `11-argocd-after-t10.txt`.
- **Terbuka:** T8–T10 mengubah folder milik dosen, jadi perlu dicatat sebagai keputusan/ADR di M1.

---

## Pekerjaan terbuka lintas milestone

Diperbarui 28 Nov. Daftar lengkap per ID: `docs/prd/00-INDEX.md` (*Status per ID*). Tabel ini hanya item yang tidak punya ID atau lintas ID.

| # | Item | Milestone | Owner | Status |
|---|---|---|---|---|
| 1 | Satukan `helpdesk-gitops` GitHub dan Gitea (merge `gitea/main` ke `main`, jangan push paksa) | M4 | ✅ 28 Nov, gitops PR #5 `6ad1e4d` |
| 2 | Lengkapi 3 file bukti walking skeleton (`api_test.txt`, `Ci_ijo.png`, `commit_in_1st_week.png`) dengan evidence standard | M3/M4 (FD-3) | Radya, B | ⬜ |
| 3 | Pindahkan isi `milestone_p13/` ke folder bernomor | FINAL (FD-3) | pemilik folder | ⬜ |
| 4 | Buktikan A2: readiness turun saat DB mati | M3/M7 (REL-3) | B | ⬜ |
| 5 | Commit skrip demo dan output `11-demo-defense/checks/` | FINAL (FD-2) | Radya | ⬜ |
| 6 | Bersihkan branch lokal yang sudah di-merge dan worktree lama | — | Radya | ⬜ |

Selesai (dari tabel lama 3 Nov): A1 fix CI di-merge; repo portofolio `docs-finpro` dibuat; ADR 010 dan 013 ditulis B (menunggu review). Proposal M0 dipindah ke FD-1; H2/H3/H5 (temuan era Java) belum dicek ulang setelah migrasi TypeScript; `.github/modernize/` masih ada di root tetapi di-ignore Git.
