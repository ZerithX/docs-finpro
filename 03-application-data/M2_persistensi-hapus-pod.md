# M2 Outcome #4: Persistensi data setelah pod dihapus

| Field | Isi |
|---|---|
| Scope | Menghapus pod `capstone-app` di namespace `capstone` lalu memverifikasi pemulihan pod dan keutuhan data tiket di PostgreSQL |
| Owner | Radya (dibantu Antigravity) |
| Source / versi | `capstone-app` `754ea29` (image `registry:5000/student/capstone-app:754ea29d6a46`), `capstone-gitops` `6ad1e4d` |
| Timestamp | 2026-12-02 12:28–12:29 WIB |
| Method | `kubectl delete pod` pada pod aktif, tunggu `kubectl rollout status deployment/capstone-app -n capstone`, cek `/q/health/ready`, lalu verifikasi `GET /api/tickets` dan `GET /api/reports/sla` dengan token Keycloak asli (`appadmin`) |
| Decision supported | PRD 01 §1 Outcome #4 (data bertahan setelah pod dihapus), ADR-008 (PostgreSQL di luar cluster), data awal untuk REL-1 |

## Observation

1. **Sebelum hapus:** pod `capstone-app-64b8648bc9-9g75l` (`1/1 Running`, IP `10.42.1.72`, node `k3d-capstone-server-0`); total 27 tiket di DB (hasil BE-9 + tiket uji sebelumnya).
2. **Hapus pod & pemulihan:**
   - `kubectl delete pod capstone-app-64b8648bc9-9g75l -n capstone`
   - `kubectl rollout status deployment/capstone-app -n capstone` selesai dalam **7,91 detik**.
   - Pod baru: `capstone-app-64b8648bc9-7nhkh` (`1/1 Running`, `RESTARTS: 0`, IP `10.42.1.74`).
3. **Verifikasi setelah pulih:**
   - `GET /q/health/ready` → `200 OK`, `{"status":"UP","checks":[{"name":"database","status":"UP"}]}`.
   - `GET /api/tickets` (`appadmin`) → **27 tiket** (sama persis dengan sebelum hapus pod).
   - `GET /api/reports/sla` (`appadmin`) → `tenant-a`: 15 tiket, 8 breach, 42,9% sesuai SLA; `tenant-b`: 12 tiket, 5 breach, 54,5% sesuai SLA (identik dengan sebelum hapus pod).

## Interpretation

Aplikasi bersifat *stateless* di Kubernetes: penghapusan pod memicu ReplicaSet membuat pod pengganti dalam < 10 detik tanpa kehilangan satu pun data tiket maupun riwayat audit karena seluruh state tersimpan di PostgreSQL eksternal (`capstone-postgres`).

## Limitation

- Pengujian dilakukan pada 1 replica sehingga ada jeda ketersediaan singkat selama ~8 detik saat pod diganti.
- Uji terpisah untuk `REL-1` (termasuk pengamatan dari sisi Kubernetes Events / Grafana jika diperlukan) tetap dicatat di folder `08-reliability-recovery/`.
