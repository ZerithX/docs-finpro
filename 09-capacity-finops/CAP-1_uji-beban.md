# CAP-1: Uji Beban (Load Test — QS4)

| Field | Isi |
|---|---|
| Scope | Uji beban 20 pengguna bersamaan (`20 VU`) selama 120 detik terhadap endpoint API inti (`GET /api/tickets`, `GET /api/units`, `GET /api/reports/sla`) dengan token Keycloak asli `usera` |
| Owner | Radya (dibantu Antigravity; area M8) |
| Source / versi | `09-capacity-finops/load-test.mjs`, `capstone-app` `v0.1.0` (`754ea29`, image `754ea29d6a46`), 27 tiket di DB (hasil BE-9) |
| Timestamp | 2026-12-03 17:30–17:32 WIB |
| Method | Menjalankan `load-test.mjs` (`VUS=20`, `DURATION_SEC=120`) ke `http://capstone.localhost:8088`, polling `kubectl top pod -n capstone` setiap 15 detik, lalu query `p95` dan `non-5xx` dari Prometheus |
| Decision supported | PRD 05 CAP-1, Quality Scenario QS4 (p95 ≤ 500 ms, error rate < 1%), input untuk CAP-2 (rightsizing) dan CAP-5 (HPA) |

## 1. Hasil Uji Beban (20 VU × 120 Detik)

| Metrik | Hasil Terukur | Target (QS4 / SLO) | Status |
|---|---|---|---|
| **Total Request** | **25.240** | — | — |
| **Throughput** | **210,31 req/s** | — | — |
| **Error Rate** | **0,000%** (`0` gagal dari `25.240` `200 OK`) | < 1% | **PASS** |
| **Latensi p50** | **92,00 ms** | — | — |
| **Latensi p95 (klien)** | **192,07 ms** | ≤ 500 ms | **PASS** |
| **Latensi p99 (klien)** | **282,38 ms** | — | — |
| **Latensi max (klien)** | **465,34 ms** | — | — |
| **Latensi p95 (Prometheus 5m)** | **168,25 ms** | ≤ 500 ms | **PASS** |
| **Non-5xx (Prometheus 5m)** | **100%** | ≥ 99% | **PASS** |

## 2. Konsumsi Resource Pod (`kubectl top pod -n capstone`)

| Waktu (WIB) | CPU (`capstone-app`) | Memori (`capstone-app`) | Keterangan |
|---|---|---|---|
| `17:30:37` | `8m` | `39Mi` | Awal beban |
| `17:30:52` | `275m` | `47Mi` | Naik |
| `17:31:07` | **`501m`** | `49Mi` | Menyentuh limit CPU `500m` |
| `17:31:22` | `499m` | `50Mi` | Stabil di limit `500m` |
| `17:31:38` | `501m` | `49Mi` | Stabil di limit `500m` |
| `17:31:53` | `500m` | `50Mi` | Stabil di limit `500m` |
| `17:32:08` | `499m` | `51Mi` | Puncak memori (`51Mi`) |
| `17:32:23` | **`502m`** | **`51Mi`** | Puncak CPU (`502m`) & memori (`51Mi`) |

## Interpretation

Aplikasi mampu melayani **210,31 req/s** (25.240 request dalam 2 menit) dengan **0% error** dan **p95 192,07 ms** (jauh di bawah batas SLO 500 ms). Dari sisi resource:
1. **CPU menyentuh batas limit `500m`** (`499m–502m`), menunjukkan bahwa beban tinggi bersifat **CPU-bound** (verifikasi JWT RS256 + serialisasi JSON) dan pod mulai mengalami *CPU throttling* pada 210 RPS.
2. **Memori sangat efisien**, hanya memuncak di **`51Mi`** (10% dari limit `512Mi`, 26,6% dari request `192Mi`).

## Limitation

- Uji beban hanya menjalankan operasi baca (`GET`), belum mencampur operasi tulis (`POST /api/tickets`, `assign`, `status`).
- Alat uji berjalan di laptop yang sama dengan cluster k3d (berbagi CPU host), dan memakai `load-test.mjs` (Node.js) karena `k6`/`hey` tidak terpasang.
