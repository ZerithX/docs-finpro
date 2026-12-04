# REL-3: Database mati → readiness turun → pulih (QS7)

| Field | Isi |
|---|---|
| Scope | Menghentikan container `capstone-postgres`, mengamati perubahan readiness probe pod, respons HTTP untuk pengguna, dan status target di Prometheus, lalu menyalakan kembali DB |
| Owner | Radya (dibantu Antigravity; area M7) |
| Source / versi | `capstone-app` `754ea29` (memuat perbaikan `pool.on('error')` dari BE-6), `capstone-postgres` (PostgreSQL 17), Prometheus (`127.0.0.1:9090`) |
| Timestamp | 2026-12-02 22:36:03 – 22:36:38 WIB |
| Method | `docker stop capstone-postgres`, polling status readiness pod, `GET /q/health/ready`, `GET /api/units`, dan query `up` Prometheus (`/api/v1/query?query=up`); lalu `docker start capstone-postgres` dan ukur waktu pulih |
| Decision supported | PRD 04 REL-3, Quality Scenario QS7 (target deteksi observabilitas ≤ 1 menit), validasi perbaikan `pool.on('error')` |

## Observation

1. **Sebelum DB dimatikan (`22:36:03 WIB`):**
   - Pod `capstone-app-64b8648bc9-rcj45` `1/1 Running`, `RESTARTS: 0`.
   - `/q/health/ready` → `200`, `GET /api/units` (`usera`) → `200`.
2. **DB dimatikan (`22:36:03.613 +07:00`):** `docker stop capstone-postgres`.
   - `22:36:14`: `podReady=true`, `/q/health/ready` → **`503`**, `/api/units` → **`500`** (sebelum *failureThreshold* readinessProbe tercapai).
   - `22:36:17` (**13,92 detik** setelah DB mati): `podReady=false` (`0/1`), `/q/health/ready` → **`503`**, `/api/units` → **`503` Service Unavailable** (pod dikeluarkan dari endpoint Service oleh Kubernetes).
3. **Observasi Prometheus (15 detik setelah readiness turun):**
   - Query `up{job="capstone-app", instance="k3d-capstone-server-0:30081"}` bernilai **`0` (DOWN)** — terdeteksi dalam ±29 detik sejak DB dimatikan (memenuhi target QS7 ≤ 1 menit).
   - Sesuai catatan PRD 04: karena pod keluar dari Service (`0/1`), request baru ke ingress mendapat `503` dari Traefik dan tidak lagi masuk ke aplikasi, sehingga di dasbor yang tampak dominan adalah status layanan **DOWN** (`up = 0`), bukan lonjakan 5xx berkelanjutan di counter aplikasi.
4. **DB dinyalakan kembali (`22:36:32.679 +07:00`):** `docker start capstone-postgres`.
   - `22:36:38` (**5,41 detik** setelah DB start): `podReady=true` (`1/1`), `/q/health/ready` → **`200`**, `/api/units` → **`200`**.
   - `RESTARTS` pod tetap **`0`** (aplikasi tidak crash saat koneksi pool Postgres terputus).

## Interpretation

Readiness probe (`/q/health/ready` yang mengecek `SELECT 1` ke DB) bekerja akurat: dalam **13,92 detik** pod ditandai `NotReady` sehingga trafik dialihkan dan pengguna mendapat `503` (bukan timeout menggantung), Prometheus mendeteksi target DOWN dalam **< 1 menit (QS7)**, dan aplikasi pulih otomatis dalam **5,41 detik** setelah DB menyala kembali tanpa restart pod (`RESTARTS: 0`).

## Limitation

- Pengamatan sisi observabilitas dilakukan lewat API Prometheus (`up = 0`), belum disertai tangkapan layar UI Grafana pada detik kejadian.
- Pengujian dilakukan saat beban rendah (1 request polling tiap 2 detik).
