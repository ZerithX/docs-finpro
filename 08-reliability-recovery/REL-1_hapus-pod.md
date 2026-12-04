# REL-1: Hapus pod → pulih otomatis (QS3)

| Field | Isi |
|---|---|
| Scope | Menghapus pod `capstone-app` di namespace `capstone` dan mengukur waktu pemulihan hingga pod baru `Ready` serta memverifikasi data tetap utuh |
| Owner | Radya (dibantu Antigravity; area M7) |
| Source / versi | `capstone-app` `754ea29` (image `registry:5000/student/capstone-app:754ea29d6a46`), `capstone-gitops` `6ad1e4d` |
| Timestamp | 2026-12-02 22:27:37 – 22:27:45 WIB |
| Method | `kubectl -n capstone delete pod --all --wait=false`, pantau `kubectl -n capstone rollout status deployment/capstone-app` dan `kubectl -n capstone wait --for=condition=Ready pod --all`, lalu verifikasi `GET /api/units` dan `GET /api/tickets` dengan token Keycloak `usera` |
| Decision supported | PRD 04 REL-1, Quality Scenario QS3 (target pemulihan ≤ 60 detik) |

## Observation

- **Sebelum hapus:** pod `capstone-app-64b8648bc9-7nhkh` (`1/1 Running`, `RESTARTS: 0`, IP `10.42.1.74`).
- **Mulai:** `2026-12-02 22:27:37.476 +07:00` → `pod "capstone-app-64b8648bc9-7nhkh" deleted`.
- **Selesai (Ready):** `2026-12-02 22:27:45.772 +07:00` → pod baru `capstone-app-64b8648bc9-rcj45` (`1/1 Running`, `RESTARTS: 0`, IP `10.42.1.75`).
- **Waktu pemulihan terukur:** **8,3 detik** (target ≤ 60 detik).
- **Verifikasi API (`usera`):**
  - `GET /api/units` → `200 OK`, `{"id":1,"code":"tenant-a","name":"Fakultas A"}`.
  - `GET /api/tickets` → `200 OK`, **15 tiket** (utuh, tidak hilang).

## Interpretation

Kubernetes ReplicaSet mendeteksi pod hilang dan membuat pod pengganti hingga lulus readiness probe dalam **8,3 detik** (jauh di bawah target QS3 ≤ 60 detik). Data tiket dan unit tetap utuh karena aplikasi bersifat *stateless* dan seluruh data tersimpan di PostgreSQL eksternal.

## Limitation

- Deployment hanya berjalan dengan **1 replica**, sehingga selama jendela ~8 detik saat pod diganti terjadi jeda ketersediaan singkat (request yang masuk pada jeda itu akan gagal sebelum pod baru `Ready`).
- Pengujian dilakukan pada kondisi beban rendah (tanpa trafik konkuren tinggi).
