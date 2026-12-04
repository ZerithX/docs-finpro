# PD-7: Tag Rilis `v0.1.0`

| Field | Isi |
|---|---|
| Scope | Menandai commit final M2 Application MVP di `capstone-app` dengan annotated tag `v0.1.0` dan mem-push ke GitHub (`origin`) serta Gitea (`gitea`) |
| Owner | Radya (dibantu Antigravity; area M4) |
| Source / versi | `capstone-app` `main` (`754ea29d6a4623260f253fbf1e0f605373f08ac9`) |
| Timestamp | 2026-12-03 16:32 WIB |
| Method | `git tag -a v0.1.0 754ea29 -m "Release v0.1.0 (M2 Application MVP)"`, `git push gitea v0.1.0`, `git push origin v0.1.0`, dan `git show v0.1.0 --no-patch` |
| Decision supported | PRD 02 PD-7, ADR-007 (pemetaan versi rilis ke SHA dan image tag immutable) |

## Observation

- **Tag:** `v0.1.0` (annotated tag)
- **Commit SHA (`capstone-app`):** `754ea29d6a4623260f253fbf1e0f605373f08ac9` (`Merge pull request #10 from ZerithX/feat/sla-report-metrics-seed`, 2026-11-24 13:23:44 +0700)
- **Image tag di registry:** `registry:5000/student/capstone-app:754ea29d6a46`
- **Digest registry:** `sha256:11b6f94a597d71fed7768a099921b6cdfbfd5d46004a460b5c015926d4334ef7`
- **Remote push:** berhasil ke `gitea` (`http://127.0.0.1:3001/student/capstone-app.git`) dan `origin` (`https://github.com/ZerithX/helpdesk-campus.git`, redirect ke `ZerithX/helpdesk-app.git`).

## Interpretation

Versi rilis `v0.1.0` terikat secara permanen ke commit `754ea29`, image tag `754ea29d6a46`, dan digest SHA-256 yang sedang berjalan di cluster.

## Limitation

- Tag `v0.1.0` dipasang secara manual setelah M2 selesai, bukan otomatis memicu workflow CI rilis khusus.
