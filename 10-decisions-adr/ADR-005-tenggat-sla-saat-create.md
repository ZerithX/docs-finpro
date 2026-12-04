# ADR-005: Tenggat SLA dihitung dan disimpan saat tiket dibuat

| Field | Isi |
|---|---|
| Status | Diterima (2026-12-02, konfirmasi owner; terbukti di CI & cluster) |
| Tanggal | 2026-11-13 |
| Owner | Radya |
| Milestone | M1 (keputusan), M2 (implementasi R4) |

## Konteks
- SLA berdasarkan prioritas (KRITIS/TINGGI/SEDANG/RENDAH). Tabel `sla_policy` sudah ada (`drizzle/0001_sla_policy.sql`, branch `feat/sla-policy`), dengan nilai usulan 30/240, 60/480, 240/1440, 480/4320 menit (respon/selesai).
- Kebijakan SLA bisa berubah lewat migrasi (`PUT /api/sla-policies` dipotong per 23 Nov). Kalau tenggat dihitung ulang dari kebijakan terkini, tiket lama ikut berubah status SLA-nya.
- Laporan SLA per unit dan metrik `campusdesk_sla_breached_tickets` harus konsisten walaupun aplikasi berjalan dengan lebih dari satu replica.

## Keputusan
Saat tiket dibuat, aplikasi membaca kebijakan untuk prioritas tiket lalu **menyimpan `response_due_at` dan `resolve_due_at`** di baris tiket. `first_response_at` diisi pada transisi pertama `OPEN → ASSIGNED`. Tiket dinyatakan **breach lewat query** (respons terlambat: `first_response_at`, atau waktu sekarang jika masih kosong, melewati `response_due_at`), bukan lewat job terjadwal yang menulis flag.

## Alternatif yang dipertimbangkan
- **Hitung tenggat setiap kali dibaca dari kebijakan terkini:** tidak ada kolom tambahan, tapi perubahan kebijakan mengubah riwayat secara diam-diam, sehingga laporan SLA bulan lalu bisa berbeda kalau dibuka hari ini. Ditolak karena merusak audit.
- **Scheduler yang menandai `breached = true`:** query laporan lebih sederhana, tapi dengan replica > 1 setiap pod menjalankan job yang sama (butuh leader election atau lock), dan nilai bisa basi di antara dua jadwal. Ditolak.
- **Simpan `policy_id` saja dan join saat dibaca:** tetap ikut berubah kalau baris kebijakan di-update. Ditolak.

## Konsekuensi
- **Positif:** riwayat SLA stabil dan bisa diaudit; tidak ada job latar sehingga aman di banyak replica; breach bisa dites deterministik dengan jam tetap (fixed clock).
- **Negatif / risiko sisa:** perubahan kebijakan hanya berlaku untuk tiket baru (harus dijelaskan ke Kepala Unit TI); dua kolom tambahan per tiket; query laporan sedikit lebih kompleks.
- **Bukti (24 Nov – 2 Des, CI & cluster):** `capstone-app/test/sla-report.test.ts` lulus di CI run 13 (`754ea29`, 166/166 tes; jam tetap: menit 30 belum breach, menit 31 breach); terbukti di cluster pada `07-observability-slo/BE-8_BE-6_metrik-laporan-cluster.md` dan `03-application-data/BE-9_seed-cluster.md` (angka breach di laporan SLA dan `/q/metrics` cocok 100%: `tenant-a` 8, `tenant-b` 5).
- **Limitasi:** breach *penyelesaian* (`resolve_due_at`) tidak dilaporkan sesuai pemotongan scope PRD 01 §3.3; skenario perubahan kebijakan di tengah jalan belum diuji terpisah karena `PUT /api/sla-policies` dipotong.
