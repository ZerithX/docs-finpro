# ADR-004: Operator dan admin lintas tenant dengan audit log

| Field | Isi |
|---|---|
| Status | Diterima (2026-12-03, terbukti di CI & cluster) |
| Tanggal | 2026-11-13 |
| Owner | C |
| Milestone | M1 / M2 |

> **Catatan untuk owner:** bagian *Konteks* sudah diisi dari dokumen tim (PRD, PROGRESS, Rencana Kerja, proposal) supaya kamu tidak mulai dari nol. Bagian *Keputusan*, *Alternatif*, dan *Konsekuensi* **ditulis sendiri oleh owner**, karena di defense setiap anggota harus bisa menjelaskan ADR ini dalam ±1 menit. Pakai pertanyaan pemandu, lalu hapus blok ini dan bagian *Pertanyaan pemandu* sebelum PR. Kirim lewat branch `docs/adr-NNN-...` dan minta review dari anggota lain.

## Konteks
- Persona Teknisi TI (`operator`) melihat dan menangani tiket **semua** unit; Kepala TI (`admin`) mengelola unit dan kebijakan SLA serta melihat laporan semua unit (PRD §3).
- Akun `operator` dan `appadmin` di realm dosen tidak masuk grup tenant mana pun (T1).
- Proposal: akses lintas tenant hanya untuk `operator`/`admin`, dan **setiap baca/tulis tiket oleh mereka dicatat di `AuditLog`** (aktor, aksi, tiket, unit target, waktu) **[PUTUS]**.
- PRD M2-3: operator/admin tidak memakai filter tenant; M6-1 meminta matriks uji role × endpoint × tenant.

## Keputusan
Role `operator` dan `admin` diizinkan mengakses tiket lintas unit/fakultas sesuai alur layanan TI terpusat. Setiap aksi perubahan status dan penugasan oleh `operator` (`ASSIGN`, `STATUS_IN_PROGRESS`, `STATUS_RESOLVED`, `STATUS_CLOSED`) dicatat dalam satu transaksi DB ke tabel `audit_log` (`actor`, `role`, `action`, `ticket_id`, `unit_id`, `at`), sedangkan pembacaan daftar/detail tidak dicatat ke `audit_log` untuk menjaga kesederhanaan dan mencegah pertumbuhan log berlebihan.

## Alternatif yang dipertimbangkan
- **Operator dibatasi per satu tenant:** membutuhkan banyak akun operator terpisah untuk tiap fakultas, tidak sesuai kebutuhan IT Service Desk kampus terpusat. Ditolak.
- **Mencatat setiap operasi `GET` lintas tenant ke `audit_log`:** memperbesar ukuran tabel `audit_log` secara cepat dan menambah penulisan DB pada endpoint baca. Tidak dipilih pada MVP (dicatat sebagai opsi pengembangan).

## Konsekuensi
- **Positif:** operator dapat menangani tiket seluruh unit dengan jejak akuntabilitas yang atomik (gagal transaksi = batal audit) seperti terbukti di `06-security/BE-5_BE-7_alur-authz.md`.
- **Negatif / risiko sisa:** `audit_log` masih berada di database PostgreSQL yang sama dengan user superuser (T6 / `SEC-5`), dan pembacaan lintas tenant oleh operator tidak meninggalkan jejak di `audit_log`.
