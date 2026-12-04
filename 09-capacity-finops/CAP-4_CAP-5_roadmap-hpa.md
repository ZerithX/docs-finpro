# CAP-4 & CAP-5: Roadmap, Risiko Sisa, Migrasi CloudStack, dan Evaluasi HPA

| Field | Isi |
|---|---|
| Scope | Konsolidasi 2 risiko sisa utama, 5 langkah prioritas berikutnya, backlog item yang dipotong (PRD 01–04), desain migrasi ke CloudStack, dan evaluasi kemampuan lanjutan HPA (CAP-5) |
| Owner | Radya (dibantu Antigravity; area M8) |
| Source / versi | `06-security/SEC-5_boundaries-kontrol.md`, `08-reliability-recovery/REL-4_restore-validasi.md`, `09-capacity-finops/CAP-1_uji-beban.md` & `CAP-2_rightsizing.md` |
| Timestamp | 2026-12-03 17:35 WIB |
| Method | Sintesis risiko sisa terukur dari M2–M8 serta pemetaan arsitektur lab k3d ke target VM CloudStack (Guideline §17) |
| Decision supported | PRD 05 CAP-4 & CAP-5, demo final #13 (dua risiko sisa + roadmap) |

---

## 1. Dua Risiko Sisa Utama (CAP-4)

1. **Single Point of Failure & Backup Manual pada PostgreSQL (dari `REL-4` & `ADR-008`):**
   - **Dampak:** seluruh state bisnis (`tickets`, `audit_log`, `units`) berada pada satu container PostgreSQL tanpa HA/replikasi; backup masih manual sehingga RPO bergantung pada kedisiplinan operator.
   - **Perbaikan:** jadwalkan backup otomatis harian (`CronJob` / timer) ke object storage terpisah dan siapkan replika *standby* saat pindah ke VM produksi.
2. **Kelemahan Keamanan Jaringan Lab & User DB Superuser (dari `SEC-5` — B1 & B5):**
   - **Dampak:** trafik Ingress berjalan tanpa TLS (`HTTP`), port `8088` terbuka di `0.0.0.0` (T11), dan aplikasi memakai user superuser DB (`T6`) sehingga celah aplikasi berpotensi mengubah `audit_log`.
   - **Perbaikan:** terminasi TLS di Load Balancer / Ingress produksi, batasi akses port worker dengan Security Group/firewall, dan terapkan `SEC-7` (role PostgreSQL non-superuser).

---

## 2. Lima Langkah Prioritas Berikutnya & Backlog yang Dipotong

| Urutan | Langkah Prioritas | Sumber / Backlog Terkait |
|---|---|---|
| **1** | Terapkan user DB non-superuser (`SEC-7`) + TLS di Ingress/LB | `SEC-5`, `SEC-7` |
| **2** | Otomatiskan backup PostgreSQL terjadwal + uji restore berkala | `REL-4`, `ADR-008` |
| **3** | Terapkan rightsizing (`CPU 200m/1000m`, `Mem 96Mi/256Mi`) + upgrade base image `node:24-alpine` (`undici`, OpenSSL) | `CAP-2`, `SEC-3` |
| **4** | Aktifkan multi-environment (`staging` & `prod` sync manual) dan HPA (`CAP-5`) | `ADR-011` (dipotong 23 Nov), `CAP-5` |
| **5** | Tambah fitur produk yang dipotong: komentar tiket, paginasi daftar tiket, kalender jam kerja SLA, & alerting otomatis | PRD 01 §3.3, PRD 04 §3 |

---

## 3. Desain Migrasi dari Lab k3d ke CloudStack (Guideline §17)

| Aspek | Yang Berubah di CloudStack | Yang Tetap Sama |
|---|---|---|
| **Compute / Cluster** | Laptop + k3d diganti **3 VM Linux** (Control Plane, Worker, DB) dengan `k3s` | Manifest Kustomize (`capstone-gitops`), Deployment, Service, Probe |
| **Jaringan & Ingress** | Port-publish `0.0.0.0:8088` diganti **IP Publik / Load Balancer CloudStack + TLS** + Security Group | Routing host Traefik Ingress, NodePort internal `30081` untuk Prometheus |
| **Storage & Database** | Volume Docker lokal diganti **Block Volume CloudStack** terpisah untuk PostgreSQL + backup ke object storage | Skema & migrasi Drizzle ORM (`0000`–`0002`), query & kontrak DB |
| **CI/CD & Identity** | Runner CI tidak lagi memakai Docker socket laptop; registry memakai registry privat internal | Pipeline GitHub/Gitea → Trivy → short-SHA image → Argo CD sync; Keycloak OIDC |

---

## 4. Evaluasi Kemampuan Lanjutan: Horizontal Pod Autoscaler — HPA (CAP-5)

- **Manfaat:** uji beban `CAP-1` menunjukkan aplikasi menjadi *CPU-bound* di `500m` pada 210 RPS. HPA dapat menambah replica secara otomatis saat utilisasi CPU melewati ambang batas (mis. 70%) tanpa intervensi manual.
- **Prasyarat:** `metrics-server` aktif (sudah ada di k3d), penetapan `requests.cpu` yang akurat (`200m` dari `CAP-2`), dan konfigurasi `replicas` tidak ditimpa paksa oleh Argo CD (atau mengabaikan `spec.replicas` di Argo CD `ignoreDifferences`).
- **Risiko & Kesiapan:** migrasi Drizzle saat startup dengan `replicas > 1` **sudah aman** karena menggunakan *PostgreSQL advisory lock* (`ADR-014`). Namun pada `ADR-015`, scrape Prometheus lewat satu Service NodePort hanya mengenai satu pod acak ketika `replicas > 1` sehingga perlu *pod-level service discovery*.
- **Keputusan:** **Diterapkan pada tahap produksi/staging berikutnya (setelah rightsizing `CAP-2` & `ignoreDifferences` Argo CD)**, tidak diaktifkan di lab `v0.1.0` karena 1 replica sudah memenuhi SLO `p95 192 ms ≤ 500 ms` pada 20 VU.

## Limitation

- Desain CloudStack dan estimasi HPA disusun berdasarkan data lab k3d dan belum diuji langsung di VM CloudStack sesungguhnya.
