# REL-2: Drift manual → self-heal Argo CD

| Field | Isi |
|---|---|
| Scope | Mengubah jumlah replica `deployment/capstone-app` secara manual dari 1 ke 3 di cluster, lalu mengamati Argo CD mengembalikan ke 1 sesuai manifest Git |
| Owner | Radya (dibantu Antigravity; area M7) |
| Source / versi | `capstone-gitops` revisi `6ad1e4d9fd5fef91ab80db2a01abc12b5188348f` (`overlays/dev`, `replicas: 1`), `argocd` Application `capstone-app` (`selfHeal=true`) |
| Timestamp | 2026-12-02 22:30:59 – 22:31:02 WIB |
| Method | `kubectl -n capstone scale deploy capstone-app --replicas=3`, pantau status Deployment, `kubectl -n capstone get events`, dan status/operationState `application/capstone-app` di namespace `argocd` |
| Decision supported | PRD 04 REL-2, prinsip GitOps (sumber kebenaran tunggal adalah Git) |

## Observation

- **Sebelum drift:** `application/capstone-app` berstatus `sync=Synced`, `health=Healthy`, `selfHeal=true`; Deployment `capstone-app` `1/1`.
- **Pemicu drift (`22:30:59.872 +07:00` / `15:30:59Z`):** `kubectl -n capstone scale deploy capstone-app --replicas=3`.
- **Event Kubernetes (`kubectl -n capstone get events`):**
  - ReplicaSet `capstone-app-64b8648bc9` sempat memicu `SuccessfulCreate` untuk 2 pod baru (`pb5fp` dan `ldxbd`).
  - Dalam **~1 detik** (`2026-12-02T15:31:00Z` = `22:31:00 WIB`), Argo CD mendeteksi *OutOfSync* dan menjalankan sinkronisasi otomatis (`Succeeded successfully synced (all tasks run)`), sehingga ReplicaSet langsung melakukan `SuccessfulDelete` / `Killing` pada kedua pod tambahan.
- **Pada `22:31:02` (~2 detik setelah scale):** `spec.replicas=1`, `status.replicas=1`, `readyReplicas=1`, dan status Argo CD kembali `Synced` / `Healthy`.

## Interpretation

Argo CD dengan `selfHeal: true` mempertahankan kondisi deklaratif dari repo Git (`capstone-gitops`) sebagai **sumber kebenaran tunggal (*single source of truth*)**. Perubahan imperatif manual lewat `kubectl scale` langsung terdeteksi sebagai drift dan dikoreksi otomatis dalam ~1–2 detik kembali ke `1` replica.

## Limitation

- Proses *OutOfSync* → *Synced* berlangsung terlalu cepat (~1 detik) sehingga tidak sempat diambil screenshot UI Argo CD pada momen *OutOfSync*.
- Uji dilakukan di lingkungan dev (`replicas: 1`); drift pada field lain (misalnya mengubah image tag langsung di Deployment) belum diuji terpisah.
