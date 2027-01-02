\# Dokumentasi Remediasi Keamanan (SAST \& DevSecOps)



Dokumen ini mencatat temuan kerentanan keamanan pada aplikasi \*\*MeetSpace\*\* beserta langkah perbaikan (remediasi) untuk kebutuhan evaluasi \*\*Quality Gate\*\* dan \*\*Bab 5 Laporan Teknis\*\*.



| No | Kategori / File | Tingkat Risiko | Deskripsi Temuan | Solusi \& Remediasi | Status |

|---|---|---|---|---|---|

| 1 | Dockerfile / `Dockerfile` | High | Risiko container berjalan sebagai user `root` yang dapat memperluas dampak jika terjadi \*container escape\*. | Menambahkan user non-root (`appuser`) dan menjalankan aplikasi menggunakan `USER appuser` serta aturan validasi OPA (`policy/dockerfile.rego`). | Diperbaiki |

| 2 | Secret Management / `.pre-commit-config.yaml` \& `ansible/` | Critical | Potensi kredensial/token asli (\*hardcoded secret\*) atau file `vault.yml` plaintext ikut ter-commit ke repository. | Menggunakan \*\*GitLeaks\*\* pada pre-commit hook, memindahkan kredensial ke `.env` (masuk `.gitignore`), dan mengenkripsi secret Ansible dengan \*\*Ansible Vault\*\* (`AES256`). | Diperbaiki |

| 3 | Dependencies / `backend/package.json` | High | Peringatan kerentanan dependensi dari hasil audit `npm install` (`1 high severity vulnerability` serta paket usang seperti `glob`/`inflight`). | Menjalankan `npm audit` secara berkala di pipeline CI/CD untuk memantau \*advisory\* keamanan dan merencanakan pembaruan versi paket mayor yang aman. | Dimonitor |

| 4 | Deployment Safety / `Jenkinsfile` | Medium | Risiko layanan \*down\* atau versi rusak tetap aktif di production jika health check gagal setelah deployment. | Memperbaiki logika \*\*rollback otomatis\*\* pada stage Production di `Jenkinsfile` dan menerapkan retry health check sebelum \*cutover\*. | Diperbaiki |



\## Catatan Pengujian

\* \*\*Unit Test \& Coverage (Jest):\*\* Seluruh 4 test suite (37 test) lulus dengan nilai coverage \*\*91.79% Statements\*\*, \*\*72.8% Branch\*\*, \*\*98.24% Functions\*\*, dan \*\*91.75% Lines\*\* (melebihi target minimal 70%).

\* \*\*Bukti Screenshot:\*\* `docs/screenshots/ci/jest-coverage.png`

