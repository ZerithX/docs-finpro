# ADR-002: Shared database, shared schema, kolom `tenant_id`

| Field | Isi |
|---|---|
| Status | Diterima (2026-12-03, terbukti di CI & cluster) |
| Tanggal | 2026-11-13 |
| Owner | C |
| Milestone | M1 |

> **Catatan untuk owner:** bagian *Konteks* sudah diisi dari dokumen tim (PRD, PROGRESS, Rencana Kerja, proposal) supaya kamu tidak mulai dari nol. Bagian *Keputusan*, *Alternatif*, dan *Konsekuensi* **ditulis sendiri oleh owner**, karena di defense setiap anggota harus bisa menjelaskan ADR ini dalam ±1 menit. Pakai pertanyaan pemandu, lalu hapus blok ini dan bagian *Pertanyaan pemandu* sebelum PR. Kirim lewat branch `docs/adr-NNN-...` dan minta review dari anggota lain.

## Konteks
- PRD §4: *Tenancy Option A*, tenant ditentukan dari token, query sadar-tenant, dan tes isolasi negatif otomatis. PRD §5 butir 2: satu DB dan satu schema bersama dengan `tenant_id`; tenant **tidak boleh** berasal dari input request.
- Tabel `units` sudah ada dengan seed `tenant-a` dan `tenant-b` (`drizzle/0000_create_units.sql`). Tiket dan komentar akan menyimpan referensi unit.
- PRD M2-3: filter tenant diterapkan di **satu tempat terpusat**; operator/admin tanpa filter tetapi tercatat di audit (ADR-004).
- Risiko di PRD §9: sebuah query lupa filter tenant → mitigasi filter terpusat + tes negatif di CI (QS1: 0 record bocor).
- Roadmap M8-4 menyebut PostgreSQL Row-Level Security sebagai kapabilitas lanjutan yang bisa dievaluasi.

## Keputusan
CampusDesk menggunakan **shared database dan shared schema** dengan kolom `unit_id` (FK ke `units`) sebagai penanda tenant. Semua query pembacaan dan perubahan tiket untuk role `user` wajib melewati satu fungsi repository terpusat (`selectTickets`) yang menerima `TenantScope` dari token JWT, bukan dari input request.

## Alternatif yang dipertimbangkan
- **Schema per tenant:** isolasi lebih kuat di level PostgreSQL, tetapi setiap penambahan unit/fakultas membutuhkan eksekusi migrasi Drizzle ke banyak schema sekaligus sehingga memperlambat perubahan skema menjelang defense. Ditolak.
- **Database per tenant:** isolasi fisik penuh, tetapi boros koneksi pool dan terlalu kompleks untuk lab single-Postgres dengan 2 unit awal (`tenant-a`, `tenant-b`). Ditolak.

## Konsekuensi
- **Positif:** migrasi skema (`drizzle/0000`–`0002`) cukup berjalan sekali, biaya operasional rendah, dan laporan SLA lintas unit (`appadmin`) mudah diagregasi.
- **Negatif / risiko sisa:** jika ada query baru yang lupa memakai `TenantScope`, data dapat bocor antar-tenant. Mitigasi: filter terpusat + tes negatif otomatis `BE-7`/`SEC-2` (QS1: 0 record bocor, `06-security/SEC-2_matriks-authz.md`). PostgreSQL Row-Level Security (RLS) dicatat di roadmap sebagai lapisan pengaman kedua.
