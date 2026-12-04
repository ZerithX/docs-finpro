# SEC-2: Matriks Otorisasi & Bukti Pengujian (BE-7)

| Field | Isi |
|---|---|
| Scope | Matriks lengkap role × endpoint × tenant berdasarkan kontrak API PRD 01 §6, ditautkan ke tes otomatis Vitest (`test/authz-matrix.test.ts`) dan uji `curl` manual dengan token Keycloak asli di cluster |
| Owner | Radya (dibantu Antigravity; area M6) |
| Source / versi | `capstone-app` `754ea29` (`v0.1.0`), image `754ea29d6a46` di namespace `capstone` |
| Timestamp | 2026-12-03 17:15–17:20 WIB |
| Method | Menjalankan `npm test -- test/authz-matrix.test.ts` (14 tes) terhadap `campusdesk_test`, serta `curl` manual ke `http://capstone.localhost:8088` menggunakan token Keycloak (`http://localhost:8081`) |
| Decision supported | PRD 03 SEC-2, PRD 01 BE-7, Quality Scenario QS1 (0 record bocor lintas tenant), ADR-003 (404 lintas tenant), ADR-004 (operator lintas tenant + audit) |

## 1. Matriks Otorisasi (Role × Endpoint × Tenant)

| Aktor | Endpoint & Kasus | Harapan | Nama Tes (`capstone-app/test/authz-matrix.test.ts`) | Hasil Vitest (3 Des) |
|---|---|---|---|---|
| **anonim** | `GET /api/units` tanpa token | **401** | `anonim × GET /api/units → 401` | PASS |
| **anonim** | `GET /api/sla-policies` tanpa token | **401** | `anonim × GET /api/sla-policies → 401` | PASS |
| **anonim** | `GET /api/sla-policies/KRITIS` tanpa token | **401** | `anonim × GET /api/sla-policies/KRITIS → 401` | PASS |
| **anonim** | `POST /api/tickets` tanpa token | **401** | `anonim × POST /api/tickets → 401` | PASS |
| **anonim** | `GET /api/tickets` tanpa token | **401** | `anonim × GET /api/tickets → 401` | PASS |
| **anonim** | `GET /api/tickets/1` tanpa token | **401** | `anonim × GET /api/tickets/1 → 401` | PASS |
| **anonim** | `POST /api/tickets/1/assign` tanpa token | **401** | `anonim × POST /api/tickets/1/assign → 401` | PASS |
| **anonim** | `POST /api/tickets/1/status` tanpa token | **401** | `anonim × POST /api/tickets/1/status → 401` | PASS |
| **`usera`** (`tenant-a`) | `GET /api/tickets/{id}` milik `tenant-b` | **404** | `usera × GET tiket tenant-b → 404` | PASS |
| **`userb`** (`tenant-b`) | `GET /api/tickets/{id}` milik `tenant-a` | **404** | `userb × GET tiket tenant-a → 404` | PASS |
| **`operator`** | `GET /api/tickets/{id}` milik `tenant-a` dan `tenant-b` | **200** | `operator × GET tiket tenant-a dan tenant-b → 200` | PASS |
| **`usera`** (`tenant-a`) | `POST /api/tickets/{id}/assign` (unit sendiri & unit lain) | **403** | `usera × assign tiket sendiri dan unit lain → 403` | PASS |
| **`userb`** (`tenant-b`) | `POST /api/tickets/{id}/assign` (unit sendiri & unit lain) | **403** | `userb × assign tiket sendiri dan unit lain → 403` | PASS |
| **`operator`** | `POST /api/tickets/{id}/assign` (tenant-a & tenant-b) | **200** (+ `audit_log`) | `operator × assign tiket tenant-a dan tenant-b → 200` | PASS |

*(Output ringkas Vitest: `Test Files 1 passed (1)`, `Tests 14 passed (14)`, durasi `5.43s`. Kasus tambahan seperti daftar `GET /api/tickets` tanpa tiket tenant lain, `operator` 403 pada `/api/reports/sla`, dan transisi `409` tercakup di `test/tickets.test.ts`, `test/sla-report.test.ts`, serta `BE-5_BE-7_alur-authz.md`.)*

## 2. Uji `curl` Manual di Cluster (Token Keycloak Asli, `17:15 WIB`)

1. **Anonim → `GET /api/tickets` (harapan `401`):**
   - Hasil: `HTTP 401`
2. **`usera` → `GET /api/tickets/21` (milik `tenant-b`, harapan `404`):**
   - Hasil: `HTTP 404`, `{"error":"NOT_FOUND","message":"Tiket tidak ditemukan"}`
3. **`usera` → `POST /api/tickets/11/assign` (harapan `403`):**
   - Hasil: `HTTP 403`, `{"error":"FORBIDDEN","message":"Hanya operator yang boleh mengambil tiket"}`
4. **`operator` → `GET /api/tickets/21` (lintas tenant, harapan `200`):**
   - Hasil: `HTTP 200`

## Interpretation

Seluruh sel matriks otorisasi terbukti di dua level sekaligus: otomatis di suite Vitest (`14/14` lulus) dan langsung di cluster Kubernetes terhadap Keycloak asli (`401`, `403`, `404`, `200`). Akses lintas-tenant oleh `user` mengembalikan `404` sehingga tidak membocorkan keberadaan ID tiket unit lain (ADR-003), sedangkan `operator` tetap diizinkan lintas-tenant.

## Limitation

- Pengetesan `curl` manual kali ini memfokuskan 4 kasus negatif/lintas-tenant (`401`, `404`, `403`, `200`); bukti lengkap alur status + `audit_log` 7 baris di cluster tercatat di `06-security/BE-5_BE-7_alur-authz.md`.
