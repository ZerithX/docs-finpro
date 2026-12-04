# SEC-4: Review Secret di Riwayat Git (3 Repository)

| Field | Isi |
|---|---|
| Scope | Pemeriksaan seluruh riwayat commit (`--all`) dan daftar file ter-track pada `campusdesk` (docs-finpro), `capstone-app`, dan `capstone-gitops` |
| Owner | Radya (dibantu Antigravity; area M6) |
| Source / versi | `campusdesk` (29 commit), `capstone-app` `754ea29` (30 commit), `capstone-gitops` `c7276dd` (25 commit) |
| Timestamp | 2026-12-03 17:00–17:05 WIB |
| Method | `git ls-files` untuk pola `*env*`, `*.pem`, `*.key`, `*secret*`, serta `git log -p --all` dengan pola `BEGIN .*PRIVATE KEY`, prefix token cloud/Git (`AKIA...`, `ghp_...`, `github_pat_...`, `glpat-...`), dan `DB_PASSWORD` non-placeholder |
| Decision supported | PRD 03 SEC-4, Quality Gate (tidak ada password/token/key asli di repository Git) |

## Observation

| Repository | Total Commit (`--all`) | File sensitif ter-track | `PRIVATE KEY` | Prefix Token (`AKIA`/`ghp_`/`glpat-`) | `DB_PASSWORD` non-placeholder | Status |
|---|---|---|---|---|---|---|
| **`campusdesk`** (root portofolio) | 29 | `ADR-006`, `ADR-011` (dokumen teks) | 1 (false positive: string contoh perintah `grep` di `docs/prd/03-security.md`) | 0 | 2 (false positive: nama variabel di `docs/lab-kit/README.md`, `ADR-014`, `PROGRESS.md`) | **BERSIH** |
| **`capstone-app`** (aplikasi) | 30 | `.env.example`, `.env.test.example` (hanya template kosong/lokal) | 0 | 0 | 0 | **BERSIH** |
| **`capstone-gitops`** (manifest) | 25 | `base/secret.example.yaml` (`DB_PASSWORD: CHANGE-ME-LOCALLY`) | 0 | 0 | 0 | **BERSIH** |

## Interpretation

Dari total **84 commit** di ketiga repository, **tidak ditemukan** satupun password database produksi, private key, atau token API asli yang pernah masuk ke riwayat Git. Seluruh file `.env` asli dan `Secret` Kubernetes tetap berada di luar Git (`kubectl create secret` / `.gitignore`).

## Limitation

- Pemindaian memakai pencocokan pola regex lewat `git log -p --all` (bukan tool eksternal `gitleaks` dengan entropi). Secret acak tanpa nama kunci/prefix standar tidak terdeteksi oleh pola sederhana, meskipun inspeksi daftar file (`git ls-files`) memastikan tidak ada file `.env` atau `.key`/`.pem` yang ter-commit.
