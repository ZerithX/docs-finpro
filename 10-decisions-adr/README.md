# 10 — Decisions (ADR)

**Milestone:** M1 (lalu bertambah sepanjang proyek) · Format: `TEMPLATE.md`

Nama file: `ADR-NNN-judul-singkat.md`, misalnya `ADR-001-modular-monolith.md`.

## Alur kerja

1. Owner mengisi bagian *Keputusan*, *Alternatif*, dan *Konsekuensi* di branch `docs/adr-NNN-...`, lalu menghapus blok catatan dan *Pertanyaan pemandu*.
2. Buka PR; **anggota lain** mereview. Reviewer harus bisa menjelaskan ADR itu dalam ±1 menit (acceptance M1).
3. Setelah merge, ubah status menjadi *Diterima*. Keputusan yang berubah tidak dihapus: status lama menjadi *Diganti oleh ADR-xxx*, lalu tulis ADR baru.

Status: **Draf (menunggu owner)** = konteks sudah diisi, keputusan belum ditulis owner · **Diusulkan** = draf lengkap, menunggu review/bukti · **Diterima** = sudah di-merge dan didukung bukti.

| No | Keputusan | Owner | Status |
|---|---|---|---|
| [001](ADR-001-modular-monolith.md) | Modular monolith | Radya | Diterima (24 Nov, konfirmasi owner; tanpa review B/C) |
| [002](ADR-002-shared-schema-tenant-id.md) | Shared schema + `tenant_id` | C | Diterima (3 Des, terbukti di CI & cluster) |
| [003](ADR-003-oidc-tenant-dari-klaim-grup.md) | OIDC + tenant dari klaim grup (404 vs 403) | C | Diterima (3 Des, terbukti di CI & cluster) |
| [004](ADR-004-operator-lintas-tenant-audit.md) | Operator lintas tenant + audit | C | Diterima (3 Des, terbukti di CI & cluster) |
| [005](ADR-005-tenggat-sla-saat-create.md) | Tenggat SLA disimpan saat tiket dibuat | Radya | Diterima (2 Des, terbukti di CI & cluster) |
| [006](ADR-006-configmap-secret.md) | ConfigMap/Secret manual | B | Diterima (3 Des, terbukti di cluster) |
| [007](ADR-007-gitops-build-once-promote.md) | GitOps build once, promote many | B | Diterima (3 Des, traceability di PD-3) |
| [008](ADR-008-postgresql-di-luar-cluster.md) | PostgreSQL di luar cluster | B | Diterima (3 Des, backup/restore di REL-4) |
| [009](ADR-009-sla-24x7.md) | SLA 24x7 | Radya | Diterima (2 Des, konfirmasi owner; domain dibebaskan dosen) |
| [010](ADR-010-db-url-service-postgres.md) | `DB_URL` via service `postgres` di `capstone-net` | B | Diterima (3 Des, terbukti di cluster) |
| [011](ADR-011-tiga-environment-satu-cluster.md) | Tiga environment dalam satu cluster | B | Diterima (3 Des; lab hanya dev, staging/prod dipotong 23 Nov) |
| [012](ADR-012-issuer-oidc.md) | Issuer OIDC (discovery `keycloak:8080`, issuer token `localhost:8081`) | Radya | Diterima (24 Nov, konfirmasi owner; tanpa review B/C) |
| [013](ADR-013-perubahan-paket-dosen.md) | Perubahan paket dosen (T2, T8–T10) | B | Diterima (3 Des, lab berjalan dengan patch) |
| [014](ADR-014-substitusi-typescript.md) | Substitusi stack aplikasi ke TypeScript (Hono + Drizzle) | Radya | Diterima (2 Des, bahasa dibebaskan dosen; terbukti di CI & cluster) |
| [015](ADR-015-prometheus-scrape-nodeport.md) | Prometheus men-scrape lewat Service NodePort di `capstone-net` | C | Diterima (3 Des, terbukti di REL-3 & OPS-1) |
