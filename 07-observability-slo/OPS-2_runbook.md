# OPS-2: Runbook Operasional CampusDesk

| Field | Isi |
|---|---|
| Scope | Prosedur penanganan insiden singkat (5–8 langkah) untuk skenario layanan DOWN/error dan penurunan kepatuhan SLA bisnis |
| Owner | Radya (dibantu Antigravity; area M5) |
| Source / versi | `08-reliability-recovery/REL-3_db-mati.md`, `07-observability-slo/OPS-1_sli-slo.md` |
| Timestamp | 2026-12-03 16:55 WIB |
| Method | Disusun dari perilaku aktual cluster saat uji kegagalan `REL-3` dan kontrak endpoint aplikasi `BE-1`–`BE-8` |
| Decision supported | PRD 04 OPS-2, kesiapan operasional saat demo & defense |

---

## Skenario 1: Status Layanan `DOWN` (`up = 0`) atau Non-5xx Turun (< 99%)

**Contoh nyata (`REL-3`, 2 Des 2026):** saat container `capstone-postgres` berhenti, `/q/health/ready` berubah ke `503`, Kubernetes menandai pod `NotReady` (`0/1`) dalam 13,92 detik, dan Prometheus mendeteksi `up = 0` dalam < 1 menit (pengguna menerima `503` dari Ingress).

1. **Cek status pod & readiness di namespace `capstone`:**
   `kubectl -n capstone get pod -o wide` (perhatikan kolom `READY` `0/1` atau status `CrashLoopBackOff`/`Pending`).
2. **Cek event Kubernetes terbaru untuk melihat penyebab probe gagal atau scheduling error:**
   `kubectl -n capstone get events --sort-by=.lastTimestamp | Select-Object -Last 15`
3. **Cek log aplikasi untuk error koneksi DB atau runtime:**
   `kubectl -n capstone logs deploy/capstone-app --tail=50`
4. **Uji langsung endpoint readiness & liveness:**
   `curl -i http://capstone.localhost:8088/q/health/ready` (jika `{"name":"database","status":"DOWN"}`, masalah ada di PostgreSQL atau jaringan `capstone-net`).
5. **Periksa container dependensi eksternal (PostgreSQL & Keycloak):**
   `docker ps -a` → pastikan `capstone-postgres` berstatus `Up (healthy)` dan `capstone-keycloak` `Up`.
6. **Pulihkan komponen yang bermasalah:**
   - Jika DB mati: `docker start capstone-postgres` (pada uji `REL-3`, pod pulih ke `1/1 Ready` dalam **5,41 detik** tanpa restart).
   - Jika konfigurasi/manifest salah setelah deploy baru: lakukan **rollback GitOps** di `capstone-gitops` (`git revert` commit terakhir lalu push, lihat `PD-4`).
7. **Verifikasi pemulihan di endpoint & Grafana:**
   Pastikan `/q/health/ready` kembali `200 UP` dan panel *Status layanan* di Grafana kembali `UP` (`1`).

---

## Skenario 2: Persentase SLA Tiket Turun (< 95%) atau Jumlah *Breach* Naik

**Gejala:** panel *Tiket breach SLA per unit* (`campusdesk_sla_breached_tickets`) meningkat atau `GET /api/reports/sla` menunjukkan `responseWithinSlaPercent < 95%`.

1. **Identifikasi unit yang terdampak lewat laporan SLA:**
   Panggil `GET /api/reports/sla` dengan token `appadmin` untuk melihat `ticketCount`, `responseBreachedCount`, dan `responseWithinSlaPercent` per unit.
2. **Cari tiket yang masih berstatus `OPEN` (belum ada respons pertama):**
   Panggil `GET /api/tickets?status=OPEN` dengan token `operator` atau `appadmin`, lalu urutkan berdasarkan `responseDueAt` terdekat.
3. **Prioritaskan tiket `KRITIS` (target respons 30 menit) dan `TINGGI` (60 menit):**
   Koordinasikan ke operator untuk segera melakukan `POST /api/tickets/{id}/assign` agar `first_response_at` tercatat dan status berpindah ke `ASSIGNED`.
4. **Cek apakah ada lonjakan tiket masuk di luar jam sibuk atau masalah performa API:**
   Periksa panel *Request API per detik* dan *Latensi API p95* di Grafana untuk memastikan operator tidak terhambat oleh aplikasi lambat.
5. **Periksa apakah breach terjadi karena kebijakan SLA 24×7 (`ADR-009`):**
   Jika tiket masuk di luar jam kerja (malam/akhir pekan), catat dalam laporan evaluasi operasional untuk Kepala Unit TI (karena SLA dihitung 24×7 tanpa kalender jam kerja).
6. **Evaluasi kapasitas operator atau penyesuaian kebijakan:**
   Jika breach berulang pada jam kerja, rekomendasikan penambahan operator pada unit terkait atau tinjau ulang target `sla_policy` lewat migrasi SQL baru.
