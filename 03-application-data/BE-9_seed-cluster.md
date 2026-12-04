# BE-9: Seed data demo di database cluster (`capstone`)

| Field | Isi |
|---|---|
| Scope | Menjalankan `npm run db:seed:dev` terhadap DB cluster `capstone` (PostgreSQL 17 di `capstone-postgres`) dan memverifikasi hasil lewat API dan `/q/metrics` |
| Owner | Radya (dibantu Antigravity) |
| Source / versi | `capstone-app` `754ea29` (image `registry:5000/student/capstone-app:754ea29d6a46`), `capstone-gitops` `6ad1e4d` |
| Timestamp | 2026-12-02 12:27–12:28 WIB |
| Method | Jalankan `npm run db:seed:dev` dua kali dengan `DB_URL=jdbc:postgresql://localhost:5432/capstone` dan `SEED_CONFIRM=capstone` (kredensial diambil dari ConfigMap/Secret cluster, tidak dicetak); verifikasi lewat `GET /api/tickets`, `GET /api/reports/sla`, `GET /q/metrics`, dan query SQL pada tabel `tickets` |
| Decision supported | PRD 01 BE-9 (data demo siap untuk defense, CAP-1 uji beban, OPS-3 panel Grafana, REL-5 restore dengan data tiket) |

## Observation

1. **Eksekusi seed (2 kali):**
   - Run 1: `20 tiket demo dibuat di capstone` (10 tiket `[demo]` untuk `tenant-a`, 10 tiket `[demo]` untuk `tenant-b`, masing-masing 4 tiket breach).
   - Run 2 (uji idempotency): `Data demo sudah ada di capstone; tidak ada perubahan`.
2. **Query PostgreSQL `capstone`:**
   - `tenant-a`: total `15` tiket (`10` tiket `[demo]` + 5 tiket uji sebelumnya).
   - `tenant-b`: total `12` tiket (`10` tiket `[demo]` + 2 tiket uji sebelumnya).
3. **Verifikasi API cluster (`http://capstone.localhost:8088`) dengan token Keycloak asli (`localhost:8081`):**
   - `GET /api/tickets` → `usera`: **15** tiket, `userb`: **12** tiket, `appadmin`: **27** tiket.
   - `GET /api/reports/sla` (`appadmin`):
     - `tenant-a`: `ticketCount: 15`, `avgFirstResponseMinutes: 68.3`, `responseBreachedCount: 8`, `responseWithinSlaPercent: 42.9`
     - `tenant-b`: `ticketCount: 12`, `avgFirstResponseMinutes: 68.3`, `responseBreachedCount: 5`, `responseWithinSlaPercent: 54.5`
4. **Verifikasi `/q/metrics`:**
   - `campusdesk_sla_breached_tickets{tenant="tenant-a"} 8`
   - `campusdesk_sla_breached_tickets{tenant="tenant-b"} 5`

## Interpretation

Skrip `db:seed:dev` berhasil mengisi 20 tiket demo ke database cluster secara aman (mensyaratkan `SEED_CONFIRM=capstone` agar tidak salah sasaran) dan idempotent. Angka tiket dan jumlah breach cocok 100% di tiga lapisan sekaligus: database PostgreSQL, REST API (termasuk isolasi tenant `usera` vs `userb`), dan gauge Prometheus di `/q/metrics`.

## Limitation

- Skrip dijalankan dari laptop ke port `localhost:5432` (tidak dari dalam pod), sesuai desain bahwa `scripts/seed-dev.ts` berada di luar `src/` dan tidak dimasukkan ke image produksi.
- Tiket uji lama (7 tiket dari pengujian 23–24 Nov) tetap ada di DB bersama 20 tiket `[demo]`.
