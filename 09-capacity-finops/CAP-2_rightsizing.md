# CAP-2: Evaluasi Rightsizing Resource Pod

| Field | Isi |
|---|---|
| Scope | Membandingkan `requests` dan `limits` CPU/memori pod `capstone-app` saat ini terhadap pemakaian puncak hasil uji beban `CAP-1` |
| Owner | Radya (dibantu Antigravity; area M8) |
| Source / versi | `capstone-gitops/base/deployment.yaml`, hasil `CAP-1_uji-beban.md` (`2026-12-03 17:30–17:32 WIB`) |
| Timestamp | 2026-12-03 17:33 WIB |
| Method | Analisis selisih antara konfigurasi manifest aktif dan konsumsi puncak `kubectl top pod` selama beban 20 VU (210,31 RPS) |
| Decision supported | PRD 05 CAP-2 (menjawab "resource mana yang kelebihan atau kekurangan?") |

## 1. Tabel Perbandingan Resource

| Status | Request CPU | Limit CPU | Request Memori | Limit Memori |
|---|---|---|---|---|
| **Saat ini (manifest GitOps)** | `100m` | `500m` | `192Mi` | `512Mi` |
| **Terpakai (puncak CAP-1, 210 RPS)** | `502m` (mentok limit) | `502m` (throttled) | `51Mi` | `51Mi` |
| **Rekomendasi Rightsizing (rilis berikutnya)** | **`200m`** | **`1000m`** | **`96Mi`** | **`256Mi`** |

## 2. Analisis Kelebihan & Kekurangan

1. **Memori — Kelebihan (Over-provisioned):**
   - `request 192Mi` dan `limit 512Mi` masih warisan konfigurasi awal Java/Quarkus. Setelah migrasi ke Node.js + Hono (`ADR-014`), konsumsi puncak saat 20 pengguna bersamaan hanya **`51Mi`** (idle `38–39Mi`).
   - Menurunkan `request` ke `96Mi` dan `limit` ke `256Mi` menghemat **50% alokasi memori** tanpa risiko OOMKill (masih menyisakan ruang ~5× dari pemakaian puncak).
2. **CPU — Kekurangan saat beban puncak (CPU-throttled):**
   - Pada beban normal/demo, CPU hanya `7m–8m`. Namun saat uji beban `210 req/s`, CPU langsung mentok di `500m` (`499m–502m`).
   - Menaikkan `request` ke `200m` dan `limit` ke `1000m` (atau menambah replica lewat HPA di `CAP-5`) akan menghilangkan throttling saat lonjakan trafik.

## 3. Keputusan untuk Lab Saat Ini

Untuk versi **`v0.1.0`** di lab menjelang defense, konfigurasi di `capstone-gitops/base/deployment.yaml` **tidak diubah** karena dengan setting saat ini (`100m/500m`, `192Mi/512Mi`) seluruh target SLO tetap terpenuhi pada beban 20 VU (`p95 = 192 ms ≤ 500 ms`, error `0%`, restart `0`), dan menghindari perubahan manifest tambahan setelah freeze. Rekomendasi `200m/1000m` CPU dan `96Mi/256Mi` memori dimasukkan ke backlog rilis berikutnya (`CAP-4`).

## Limitation

- Angka puncak `51Mi` berasal dari `kubectl top pod` pada beban `GET` 2 menit; beban tulis + query laporan besar dalam jangka panjang dapat sedikit menaikkan heap V8 Node.js.
