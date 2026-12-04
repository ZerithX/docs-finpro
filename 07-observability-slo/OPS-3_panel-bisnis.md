# OPS-3: Panel Metrik Bisnis Tiket di Dasbor Grafana

| Field | Isi |
|---|---|
| Scope | Menambahkan panel `campusdesk_sla_breached_tickets` dan `campusdesk_tickets_created_total` ke JSON dasbor `CampusDesk — Service Health` (dashboard as code) serta memperbarui provisioning Grafana |
| Owner | Radya (dibantu Antigravity; area M5) |
| Source / versi | `07-observability-slo/grafana/campusdesk-service-health.json` (v2), `Final_Project/infrastructure/grafana/provisioning/dashboards/json/campusdesk-service-health.json` |
| Timestamp | 2026-12-03 16:50–16:54 WIB |
| Method | Mengedit JSON dasbor (menambah panel `id: 11` dan `id: 12` + memperbarui teks panduan `id: 1`), validasi JSON, menyalin ke folder provisioning Grafana, `docker restart capstone-grafana`, lalu memverifikasi query PromQL dan `/api/health` Grafana |
| Decision supported | PRD 04 OPS-3, PRD 01 BE-8 (dasbor menampilkan tiket per unit) |

## Observation

1. **Panel baru yang ditambahkan ke JSON dasbor (`version: 2`, total 12 panel):**
   - **Panel `id: 11` (`stat`, `gridPos y=23, w=12`):** *Tiket breach SLA per unit* — query `campusdesk_sla_breached_tickets{job="capstone-app"}`, legend `{{tenant}}`.
   - **Panel `id: 12` (`timeseries`, `gridPos y=23, x=12, w=12`):** *Tiket baru dibuat per unit & prioritas* — query `sum by (tenant, priority) (campusdesk_tickets_created_total{job="capstone-app"})`, legend `{{tenant}} · {{priority}}`.
   - **Panel `id: 1` (`text`):** teks pengantar diperbarui untuk merujuk `07-observability-slo/OPS-1_sli-slo.md` dan menjelaskan panel bisnis di baris bawah.
2. **Validasi & reload Grafana:**
   - `ConvertFrom-Json` lulus: `12` panel.
   - Salinan file di `Final_Project/infrastructure/grafana/provisioning/dashboards/json/` diperbarui dan `capstone-grafana` di-restart (`GET /api/health` → `database: ok`, Grafana `13.2.4`).
3. **Verifikasi data PromQL di Prometheus (`16:54 WIB`):**
   - `campusdesk_sla_breached_tickets`: `tenant-a = 9`, `tenant-b = 6`.
   - `campusdesk_tickets_created_total`: 8 seri (`tenant-a`/`tenant-b` × 4 prioritas) bernilai `0` sejak pod terakhir start (`qdkw9`).

## Interpretation

Dasbor Grafana kini menggabungkan metrik teknis (UP/DOWN, non-5xx, p95, RSS, event loop lag) dan metrik bisnis tiket per unit dalam satu file JSON yang terkelola sebagai *dashboard as code*.

## Limitation

- Pembacaan detail isi dasbor lewat HTTP API `/api/dashboards/uid/campusdesk-service-health` tanpa autentikasi mengembalikan `401 Unauthorized` (password admin di volume lokal berbeda dari default). Tampilan visual UI setelah reload dapat dicek langsung di browser `http://127.0.0.1:3000`.
