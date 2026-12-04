# CAP-3: Model Biaya (FinOps) CampusDesk

| Field | Isi |
|---|---|
| Scope | Estimasi biaya bulanan infrastruktur setara lab pada cloud publik, biaya per tenant (unit), biaya per tiket, serta perbandingan dengan private cloud kampus (CloudStack) |
| Owner | Radya (dibantu Antigravity; area M8) |
| Source / versi | `digitalocean.com/pricing` (Basic Regular SSD Droplets, diakses `2026-12-03`), hasil kebutuhan resource dari `CAP-1` & `CAP-2` |
| Timestamp | 2026-12-03 17:34 WIB |
| Method | Pemetaan kebutuhan VM setara arsitektur 3-node (control plane, worker, database) ke harga publik DigitalOcean, lalu pembagian biaya per tenant dan per volume tiket bulanan |
| Decision supported | PRD 05 CAP-3, demo final #12 (asumsi kapasitas dan biaya) |

## 1. Asumsi Infrastruktur & Sumber Harga

- **Sumber harga:** DigitalOcean Basic Droplet (Regular SSD), diakses `2026-12-03` (`https://www.digitalocean.com/pricing/droplets`).
- **Kurs acuan (ilustrasi):** 1 USD = Rp 16.000.

| Komponen | Peran Workload | Spesifikasi VM | Harga/Bulan (USD) |
|---|---|---|---|
| **VM 1 — Control Plane** | `k3s` server + Traefik Ingress + Argo CD | 2 vCPU, 4 GB RAM, 80 GB SSD | **$24,00** |
| **VM 2 — Worker** | `capstone-app` (puncak 502m CPU, 51 MiB RAM) + Keycloak | 2 vCPU, 2 GB RAM, 60 GB SSD | **$18,00** |
| **VM 3 — Database** | PostgreSQL 17 + penyimpanan dump backup | 1 vCPU, 2 GB RAM, 50 GB SSD | **$12,00** |
| **Total Infrastruktur** | **3 VM (single-region, tanpa HA)** | **5 vCPU, 8 GB RAM, 190 GB SSD** | **$54,00 / bulan** (~Rp 864.000) |

*(Catatan: Prometheus/Grafana dapat dijalankan di VM Control Plane/Worker yang sama atau menggunakan stack monitoring bersama milik TI kampus sehingga tidak dihitung sebagai VM terpisah.)*

## 2. Biaya per Tenant dan per Tiket

- **Biaya per unit/tenant (2 unit aktif: `tenant-a`, `tenant-b`):**
  - `$54,00 / 2 unit` = **$27,00 / unit / bulan** (~Rp 432.000).
  - *Catatan skala:* karena kapasitas `capstone-app` mampu menangani 210 RPS (hasil `CAP-1`), jika melayani **10 fakultas** di infrastruktur yang sama, biaya per unit turun menjadi **$5,40 / unit / bulan**.
- **Biaya per tiket:**
  - **Asumsi volume:** 250 tiket/unit/bulan (~12 tiket per hari kerja per fakultas) → total **500 tiket/bulan** untuk 2 unit.
  - **Perhitungan:** `$54,00 / 500 tiket` = **$0,108 / tiket** (~Rp 1.728 / tiket).

## 3. Perbandingan dengan CloudStack Kampus (Guideline §17)

Jika CampusDesk di-deploy di **private cloud / CloudStack milik kampus**, tidak ada tagihan bulanan ke penyedia cloud publik. Biaya bergeser menjadi **biaya operasional internal (CapEx/OpEx TI kampus)**: penyusutan server fisik, listrik/pendingin ruang server, dan jam kerja administrator infrastruktur. Dari sisi arsitektur, alokasi vCPU/RAM yang sama (`5 vCPU / 8 GB RAM`) tetap menjadi dasar permintaan *quota* VM di CloudStack.

## Limitation

- Perhitungan belum memasukkan biaya bandwidth egress tambahan (asumsi masuk kuota transfer 2–4 TB bawaan paket), backup object storage eksternal (S3), maupun biaya High Availability (multi-master + replika DB akan menggandakan biaya minimal ~2×).
