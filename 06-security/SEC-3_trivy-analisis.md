# SEC-3: Analisis Kerentanan Trivy Image `capstone-app`

| Field | Isi |
|---|---|
| Scope | Scan kerentanan image aktif `registry:5000/student/capstone-app:754ea29d6a46` (`alpine 3.24.4` + `node-pkg`) |
| Owner | Radya (dibantu Antigravity; area M6) |
| Source / versi | Image `754ea29d6a46` (digest `sha256:11b6f94a597d71fed7768a099921b6cdfbfd5d46004a460b5c015926d4334ef7`), Trivy `0.76.0`, DB Trivy per `2026-12-03` |
| Timestamp | 2026-12-03 17:20 WIB |
| Method | `docker run --rm --network capstone-net -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --insecure --severity HIGH,CRITICAL --format table registry:5000/student/capstone-app:754ea29d6a46` |
| Decision supported | PRD 03 SEC-3, demo final #8 (penjelasan prioritas temuan scan, bukan sekadar membaca laporan) |

## 1. Ringkasan Temuan (`HIGH` & `CRITICAL`)

- **CRITICAL:** **0**
- **HIGH:** **32** total (**7** di layer OS `alpine 3.24.4`, **25** di `Node.js (node-pkg)`).
- *(Perbandingan historis: saat CI run 11 pada 23 Nov tercatat 0 Alpine + 6 Node HIGH; jumlah temuan meningkat pada 3 Des karena pembaruan basis data CVE Trivy terbaru mencakup CVE 2026 pada `tar` dan paket Alpine.)*

| Layer / Paket | Versi Terpasang | Jumlah & Severity | Contoh CVE | Versi Perbaikan |
|---|---|---|---|---|
| `tar` (`node-pkg`, CLI npm) | `7.5.22` | 19 HIGH | `CVE-2026-140230` .. `CVE-2026-140252` | `7.5.24` / `8.0.0` / `8.0.2` |
| `undici` (`node-pkg`, HTTP client) | `6.28.0` | 4 HIGH | `CVE-2026-109383`, `CVE-2026-109869`, `CVE-2026-19534`, `CVE-2026-87018` | `6.29.1` / `7.30.1` / `8.12.2` |
| `brace-expansion` (`node-pkg`, CLI npm) | `5.0.9` | 2 HIGH | `CVE-2026-102276`, `CVE-2026-102278` | `5.0.10` / `5.0.11` |
| `libcrypto3` & `libssl3` (Alpine) | `3.5.9-r0` | 4 HIGH | `CVE-2026-107494`, `CVE-2026-124709` | `3.5.9-r2` / `3.5.10-r0` |
| `busybox` & `ssl_client` (Alpine) | `1.37.0-r31` | 2 HIGH (+1 OS) | `CVE-2026-140044` | `1.37.0-r32` |

## 2. Tiga Prioritas Teratas & Keputusan

1. **Prioritas 1 — `undici` (`6.28.0`, 4 HIGH, termasuk `CVE-2026-109383` TLS certificate validation bypass):**
   - **Konteks runtime:** bagian dari runtime Node.js; aplikasi `capstone-app` melakukan panggilan keluar (`fetch` di `jose`) ke Keycloak (`http://keycloak:8080`) di dalam jaringan internal `capstone-net`.
   - **Keputusan:** **Tunda di lab / Jadwalkan upgrade base image `node:24-alpine` sebelum produksi**, karena di lab panggilan keluar masih HTTP internal, namun saat memakai HTTPS eksternal di produksi (CloudStack) validasi sertifikat menjadi kritikal.
2. **Prioritas 2 — `libcrypto3` / `libssl3` (OpenSSL `3.5.9-r0`, 4 HIGH: DoS QUIC frame & memory leak):**
   - **Konteks runtime:** library TLS sistem operasi; di lab pod tidak menerminasi QUIC/TLS secara langsung.
   - **Keputusan:** **Terima di lab / Perbaiki di `Dockerfile` rilis berikutnya** dengan menambahkan `apk upgrade --no-cache` pada stage runtime.
3. **Prioritas 3 — `tar` (`7.5.22`, 19 HIGH) & `brace-expansion` (`5.0.9`, 2 HIGH):**
   - **Konteks runtime:** keduanya adalah dependensi **bawaan tool CLI `npm`** di image `node:24-alpine`, **bukan** dependensi aplikasi (`capstone-app/package.json` hanya memakai `hono`, `drizzle-orm`, `pg`, `jose`, `prom-client`, `zod`). Kode aplikasi tidak pernah mengekstrak arsip `tar` maupun memanggil `npm` saat berjalan.
   - **Keputusan:** **Terima untuk lab** (tidak terekspos saat runtime); perbaikan jangka panjang di roadmap adalah menghapus binary `npm` dari stage runtime `Dockerfile` atau memakai base image distroless Node.

## 3. Apa yang Dibuktikan Scan dan Apa yang Tidak

- **Dibuktikan oleh Trivy:** daftar kerentanan yang sudah diketahui publik (CVE) pada paket OS Alpine dan paket Node/npm yang tersimpan di dalam image container hingga basis data kerentanan tanggal `2026-12-03` (termasuk memastikan **0 CRITICAL**).
- **Tidak dibuktikan oleh Trivy:**
  - Apakah fungsi rentan tersebut benar-benar terpanggil (*reachable*) oleh jalur eksekusi aplikasi saat runtime.
  - Kerentanan logika bisnis atau otorisasi (misalnya kebocoran data antar-tenant atau bypass role — itu dibuktikan di `SEC-2_matriks-authz.md`).
  - Kebocoran secret di repository Git atau kesalahan konfigurasi Kubernetes/Ingress (itu dibuktikan di `SEC-4` dan `SEC-5`).

## Limitation

- Tidak dilakukan rebuild & push image baru (`Dockerfile` tidak diubah pada tahap ini) karena fitur kode `capstone-app` sudah dibekukan pada tag `v0.1.0` (`754ea29`) dan Trivy di CI menggunakan `--exit-code 0` (mode laporan).
