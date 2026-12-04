# SEC-5: Evaluasi Ancaman, Kontrol, dan Risiko Sisa (B1–B7)

| Field | Isi |
|---|---|
| Scope | Pemetaan kontrol yang sudah terbukti dan risiko sisa pada seluruh Trust Boundary (B1–B7) dan Failure Boundary (F1–F7) |
| Owner | Radya (dibantu Antigravity; area M6) |
| Source / versi | `02-architecture/boundaries.md` (diperbarui per 3 Des 2026), `capstone-app` `v0.1.0` (`754ea29`), `capstone-gitops` `c7276dd` |
| Timestamp | 2026-12-03 17:22 WIB |
| Method | Menautkan setiap boundary pada `02-architecture/boundaries.md` ke bukti pengujian nyata dari M2, M4, M5, M6, dan M7 |
| Decision supported | PRD 03 SEC-5, persiapan tanya-jawab defense terkait batas kepercayaan dan risiko sisa |

## 1. Kontrol Terbukti per Trust Boundary (B1–B7)

| Boundary | Ancaman Utama | Kontrol Terbukti & Tautan Bukti | Status | Risiko Sisa |
|---|---|---|---|---|
| **B1** (Klien → Traefik Ingress) | Penyadapan trafik, akses endpoint internal | Routing khusus host `capstone.localhost`; endpoint `/api/*` wajib JWT (`BE-2`); hanya `/q/*` terbuka | 🟡 | **HTTP tanpa TLS di lab**; **Ingress ter-publish di `0.0.0.0:8088` (T11)** sehingga bisa diakses dari jaringan lokal selain localhost |
| **B2** (Ingress → Pod Aplikasi) | Akses anonim, eskalasi hak akses | Middleware `requireAuth` default-deny di `/api/*`; guard role per route; terbukti 14/14 tes CI + `curl` 401/403 (`06-security/SEC-2_matriks-authz.md`) | ✅ | Endpoint baru di masa depan bisa lupa diberi guard jika tidak melewati review + tes `SEC-2` |
| **B3** (Aplikasi ↔ Keycloak) | Token palsu, issuer mismatch | Verifikasi signature RS256 via JWKS (`keycloak:8080`), validasi `iss` (`OIDC_TOKEN_ISSUER`), `exp`, `azp === capstone-app`; mapper grup diekspor (`06-security/SEC-1_isi-token.md`, `03-application-data/BE-2_auth-cluster.md`) | ✅ | Token yang terbit dari host selain `localhost:8081` ditolak (`401`); realm masih memakai kredensial demo lab |
| **B4** (Tenant A ↔ Tenant B) | Kebocoran data lintas unit | `tenant_id` hanya dari klaim `groups` token; filter terpusat di repository; akses unit lain → **404**; aksi operator tercatat di `audit_log` (`06-security/SEC-2_matriks-authz.md`, `06-security/BE-5_BE-7_alur-authz.md`) | ✅ | Isolasi masih di lapisan aplikasi (belum PostgreSQL Row-Level Security / RLS); pembacaan daftar oleh `operator` tidak diaudit |
| **B5** (Aplikasi ↔ PostgreSQL) | Kredensial bocor, hak akses DB berlebihan | Password DB disimpan di Kubernetes Secret (`kubectl create secret`), 0 secret di riwayat Git (`06-security/SEC-4_review-secret.md`); Postgres hanya di jaringan `capstone-net` | 🟡 | **Aplikasi masih memakai user superuser DB (`POSTGRES_USER=capstone`, T6)**; `SEC-7` (role non-superuser) belum diterapkan |
| **B6** (Developer → Git → CI → Registry) | Kode/dependensi rentan, image tidak terlacak | PR + review; CI `npm ci` + `typecheck` + `test` + Trivy; image tag immutable short-SHA + digest (`05-ci-cd-gitops/PD-3_traceability-qs6.md`, `06-security/SEC-3_trivy-analisis.md`) | 🟡 | **CI runner memakai Docker socket host** (bisa mengontrol Docker host); Trivy berjalan dengan `--exit-code 0`; registry lokal tanpa autentikasi |
| **B7** (Repo GitOps → Argo CD → Cluster) | Perubahan cluster tanpa jejak | CI hanya commit tag ke `capstone-gitops`; Argo CD `selfHeal=true` menjaga Git sebagai sumber kebenaran; rollback terbukti (`05-ci-cd-gitops/PD-4_rollback-gitops.md`, `08-reliability-recovery/REL-2_drift-self-heal.md`) | ✅ | **Kredensial tulis repo GitOps (`GITOPS_PASSWORD`)** memberi kendali penuh atas image yang ter-deploy ke cluster |

## 2. Daftar Minimum Risiko Sisa Lab (Wajib Dijelaskan saat Defense)

1. **Docker socket host pada CI runner:** container `capstone-gitea-runner` me-mount `/var/run/docker.sock` dari laptop host untuk membangun image, sehingga kompromi pada pipeline CI berarti akses penuh ke daemon Docker host.
2. **HTTP tanpa TLS:** komunikasi klien → Ingress (`capstone.localhost:8088`) dan aplikasi → Keycloak/Postgres berjalan tanpa enkripsi TLS di lab lokal.
3. **Ingress ter-publish di `0.0.0.0:8088` (T11):** port ingress k3d terbuka pada seluruh interface jaringan laptop, bukan hanya `127.0.0.1` (perbaikan memerlukan pembuatan ulang cluster).
4. **User database aplikasi masih superuser (T6):** `capstone-app` terhubung memakai `capstone` (superuser PostgreSQL), sehingga jika aplikasi tereksploitasi dapat mengubah seluruh skema/tabel DB termasuk `audit_log`.
5. **Kredensial tulis repo GitOps (`GITOPS_PASSWORD`):** siapa pun yang memegang kredensial push ke `capstone-gitops` dapat mengganti tag image yang di-deploy otomatis oleh Argo CD.

## Limitation

- `SEC-7` (user DB non-superuser) dan NetworkPolicy/TLS tidak diterapkan di lab sesuai pemotongan scope PRD 03 §3, dan seluruh poin di atas didokumentasikan sebagai risiko sisa menuju deployment produksi/CloudStack (`CAP-4`).
