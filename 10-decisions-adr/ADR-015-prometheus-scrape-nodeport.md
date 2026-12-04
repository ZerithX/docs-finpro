# ADR-015: Prometheus men-scrape lewat Service NodePort di `capstone-net`

| Field | Isi |
|---|---|
| Status | Diterima (2026-12-03, terbukti di cluster & REL-3/OPS-1) |
| Tanggal | 2026-11-13 |
| Owner | C |
| Milestone | M5 |

> **Catatan untuk owner:** bagian *Konteks* sudah diisi dari dokumen tim (PRD, PROGRESS, Rencana Kerja, proposal) supaya kamu tidak mulai dari nol. Bagian *Keputusan*, *Alternatif*, dan *Konsekuensi* **ditulis sendiri oleh owner**, karena di defense setiap anggota harus bisa menjelaskan ADR ini dalam ±1 menit. Pakai pertanyaan pemandu, lalu hapus blok ini dan bagian *Pertanyaan pemandu* sebelum PR. Kirim lewat branch `docs/adr-NNN-...` dan minta review dari anggota lain.

## Konteks
Analisis teknis sudah ditulis Radya saat memperbaiki T2 (10 Nov); lihat `07-observability-slo/README.md` bagian *Arsitektur scrape* dan *Catatan bukti*. Ringkasan fakta:

- Konfigurasi asli dosen men-scrape `host.docker.internal:8088/q/metrics`; hasilnya DOWN, HTTP 404, karena Ingress hanya melayani host `capstone.localhost` (`Final_Project/evidence-raw/12-up-observability.txt`).
- Mengirim header `Host` dari Prometheus ditolak: `setting header "Host" is not allowed`.
- Rule Ingress tanpa host akan membuat metrik terbuka ke jaringan luar, karena ingress ter-publish di `0.0.0.0:8088` (T11).
- Perbaikan: Service `capstone-app-metrics` NodePort 30081 (`capstone-gitops/base/service-metrics.yaml`, belum di-merge), target `k3d-capstone-server-0:30081`. Target UP saat diuji dengan Service sementara (`evidence-raw/13-prometheus-target-up.txt`).
- Limitasi yang sudah tercatat: scrape lewat Service mengenai pod acak bila replica > 1; staging/prod butuh nodePort berbeda.

## Keputusan
Prometheus men-scrape endpoint `/q/metrics` secara langsung melalui Service Kubernetes `capstone-app-metrics` bertipe **NodePort (port 30081)** pada target `k3d-capstone-server-0:30081` di dalam jaringan Docker `capstone-net`, tanpa melewati Traefik Ingress.

## Alternatif yang dipertimbangkan
- **Scrape lewat Ingress dengan header `Host: capstone.localhost`:** ditolak oleh `promtool` (`setting header "Host" is not allowed`).
- **Rule Ingress tanpa host (`*`):** akan mengekspos `/q/metrics` ke jaringan luar karena Ingress ter-publish di `0.0.0.0:8088` (T11). Ditolak.

## Konsekuensi
- **Positif:** Prometheus konsisten mendapat status `up = 1` (`07-observability-slo/OPS-1_sli-slo.md`) dan mendeteksi target `up = 0` saat DB mati (`08-reliability-recovery/REL-3_db-mati.md`) tanpa membuka rute `/q/metrics` di Ingress publik.
- **Negatif / risiko sisa:** saat replica > 1, scrape melalui satu Service akan mengenai pod secara acak (tidak per-pod), dan di lingkungan produksi nantinya perlu diganti dengan Prometheus Kubernetes service discovery (`kubernetes_sd_configs`) atau ServiceMonitor. Endpoint `/q/metrics` sendiri tidak memakai autentikasi dan hanya berisi metrik agregat.
