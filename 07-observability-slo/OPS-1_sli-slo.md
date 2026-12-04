# OPS-1: Dokumen SLI & SLO CampusDesk

| Field | Isi |
|---|---|
| Scope | Definisi Service Level Indicator (SLI), target Service Level Objective (SLO), query PromQL persisnya, dan hasil pengukuran aktual |
| Owner | Radya (dibantu Antigravity; area M5) |
| Source / versi | `07-observability-slo/grafana/campusdesk-service-health.json` (v2), Prometheus `127.0.0.1:9090`, `capstone-app` `754ea29` |
| Timestamp | 2026-12-03 16:54 WIB (plus acuan observasi 2026-11-24 `observe-20261124-130215.txt`) |
| Method | Menyelaraskan definisi SLI/SLO PRD 04 dengan query PromQL yang berjalan di dasbor Grafana dan memverifikasi hasil query ke API Prometheus |
| Decision supported | PRD 04 OPS-1, demo final #9 (menjelaskan SLI/SLO untuk Kepala Unit TI) |

## 1. Tabel SLI / SLO

| SLI | Definisi & Jendela Pengukuran | Target SLO | Audiens | Query PromQL / Sumber |
|---|---|---|---|---|
| **Ketersediaan (Availability)** | Persentase request `/api/*` yang tidak berstatus `5xx` pada jendela geser 5 menit | **≥ 99%** | Kepala Unit TI | `100 * (1 - ((sum(rate(http_server_requests_seconds_count{job="capstone-app",route!~"/q/.*",status=~"5.."}[5m])) or vector(0)) / clamp_min(sum(rate(http_server_requests_seconds_count{job="capstone-app",route!~"/q/.*"}[5m])) or vector(0), 1e-9)))` |
| **Latensi (Latency)** | Persentil ke-95 (p95) durasi request `/api/*` pada jendela 5 menit | **≤ 500 ms** | Kepala Unit TI | `1000 * histogram_quantile(0.95, sum by (le) (rate(http_server_requests_seconds_bucket{job="capstone-app",route!~"/q/.*"}[5m])))` |
| **Kepatuhan SLA Bisnis** | Persentase tiket yang direspons pertama kali tepat waktu (`first_response_at <= response_due_at`) per unit | **≥ 95%** | Kepala Unit TI & pimpinan unit | Endpoint `GET /api/reports/sla` + gauge `campusdesk_sla_breached_tickets{job="capstone-app"}` |

*(Metrik pendukung tambahan di dasbor: `max(up{job="capstone-app"})` untuk status layanan UP/DOWN, `process_resident_memory_bytes` terhadap limit 512 MiB, dan `nodejs_eventloop_lag_p99_seconds`.)*

## 2. Penjelasan Teknis untuk Audiens Non-Teknis

- **Kenapa `/q/*` (`/q/health/*`, `/q/metrics`) tidak dihitung:** endpoint probe Kubernetes dan scrape Prometheus dipanggil setiap beberapa detik oleh infrastruktur, bukan oleh pengguna kampus. Jika dihitung, trafik sintetis probe akan menyembunyikan error atau latensi API bisnis yang dirasakan pengguna.
- **Kenapa `404` dan `401`/`403` tetap dihitung sebagai non-5xx:** kode `4xx` adalah respons bisnis/keamanan yang benar (misalnya akses tanpa token `401` atau isolasi lintas-tenant `404`), bukan kegagalan server.
- **Jendela pengukuran `[5m]`:** memakai rata-rata bergerak 5 menit agar lonjakan sesaat tetap terlihat, tetapi tidak terlalu sensitif terhadap satu kali jeda scrape.

## 3. Hasil Pengukuran Aktual (Terverifikasi)

- **Status layanan (`2026-12-03 16:54 WIB`):** `up = 1` (**UP**), `non-5xx = 100%`.
- **Latensi p95 (pengamatan beban 126 request di `observations/observe-20261124-130215.txt`):** **6,65 ms** (jauh di bawah SLO ≤ 500 ms), `non-5xx = 100%`, RSS `93,35 MiB`.
- **Metrik bisnis (`2026-12-03 16:54 WIB`):** `campusdesk_sla_breached_tickets` terbaca di Prometheus: `tenant-a = 9`, `tenant-b = 6` (berasal dari data seed demo `BE-9` yang sengaja menyertakan tiket *breach*).

## Limitation

- Trafik yang diukur saat ini masih berasal dari **request uji buatan** (*synthetic/demo traffic*), belum trafik produksi pengguna kampus sungguhan.
- Saat tidak ada request `/api/*` dalam 5 menit terakhir, query `histogram_quantile` p95 menampilkan `NaN` (`No data` di Grafana) karena tidak ada sampel di *bucket* pada jendela tersebut.
