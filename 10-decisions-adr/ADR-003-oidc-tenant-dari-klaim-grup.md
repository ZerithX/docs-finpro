# ADR-003: OIDC Keycloak, tenant dari klaim `groups`, akses lintas tenant → 404

| Field | Isi |
|---|---|
| Status | Diterima (2026-12-03, terbukti di CI & cluster) |
| Tanggal | 2026-11-13 |
| Owner | C |
| Milestone | M1 / M2 |

> **Catatan untuk owner:** bagian *Konteks* sudah diisi dari dokumen tim (PRD, PROGRESS, Rencana Kerja, proposal) supaya kamu tidak mulai dari nol. Bagian *Keputusan*, *Alternatif*, dan *Konsekuensi* **ditulis sendiri oleh owner**, karena di defense setiap anggota harus bisa menjelaskan ADR ini dalam ±1 menit. Pakai pertanyaan pemandu, lalu hapus blok ini dan bagian *Pertanyaan pemandu* sebelum PR. Kirim lewat branch `docs/adr-NNN-...` dan minta review dari anggota lain.

## Konteks
- Realm `capstone` dosen punya role `user`, `operator`, `admin`, tetapi **tidak punya mapper grup** ke token (T1). Tugas C1: tambah *Group Membership mapper* (claim `groups`) di client `capstone-app`, export realm tanpa secret, decode token `usera`/`userb`/`operator` sebagai bukti di `06-security/`.
- Setelah mapper aktif, token berisi `groups: ["/tenant-a"]`. Role dibaca dari `realm_access.roles`, **bukan** dari `groups` (TASKS temuan 6). Pemetaan tenant: `/tenant-a` → `units.code = tenant-a`.
- Proposal: authZ berbasis role **[PUTUS]**; akses `user` ke tiket unit lain menghasilkan **404** agar tidak membocorkan keberadaan tiket **[USUL]**, difinalkan di ADR ini. Acceptance M2 menulis "404 (atau 403, sesuai ADR 003)".
- Detail issuer token/JWKS dicatat terpisah di ADR-012 (Radya).

## Keputusan
Identitas `tenant` diambil eksklusif dari klaim `groups` di access token OIDC Keycloak (`/tenant-a` → `units.code = tenant-a`), sedangkan role diambil hanya dari `realm_access.roles`. Akses `user` terhadap tiket milik unit lain mengembalikan **404 Not Found** (bukan 403) agar tidak membocorkan keberadaan ID tiket unit lain.

## Alternatif yang dipertimbangkan
- **Mengambil tenant dari header `X-Tenant-Id` atau parameter body/query:** mudah dipalsukan oleh klien jika tidak divalidasi ulang terhadap klaim token. Ditolak karena berisiko IDOR / *cross-tenant spoofing*.
- **Mengembalikan `403 Forbidden` untuk akses tiket unit lain:** lebih informatif saat debugging, tetapi memberi tahu penyerang bahwa ID tiket tersebut valid di unit lain (*existence oracle*). Ditolak.

## Konsekuensi
- **Positif:** kebenaran tenant dan role terikat pada signature RS256 Keycloak (`BE-1`, `BE-2`, `SEC-1`), dan ID tiket antar-unit tidak dapat ditebak.
- **Negatif / risiko sisa:** `user` yang tidak memiliki grup tenant atau memiliki lebih dari satu grup ditolak (`403`); dukungan pengguna multi-fakultas memerlukan perubahan desain di luar scope MVP. Terbukti di `06-security/SEC-2_matriks-authz.md` dan `06-security/SEC-1_isi-token.md`.
