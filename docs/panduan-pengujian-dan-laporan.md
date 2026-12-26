# Panduan Pengujian Lengkap & Checklist Laporan UAS DevOpsSec

Panduan ini memetakan langkah pengujian nyata (*end-to-end*) untuk **seluruh komponen tugas (a s.d. g)** agar Anda dapat langsung menjalankan, mengambil screenshot bukti, dan menyusun **Laporan Teknis Kelompok (40%)** serta **Demo Live (40%)**.

---

## Ringkasan Port Service

| Service | URL / Port | Kredensial Default |
| --- | --- | --- |
| Aplikasi MeetSpace (via Nginx) | `http://localhost:8080` | Admin: `admin@meetspace.id` / `Admin@12345` · User: `budi@meetspace.id` / `User@12345` |
| API Health Check | `http://localhost:8080/health` | Public |
| Prometheus Metrics | `http://localhost:9090` | Public |
| Alertmanager | `http://localhost:9093` | Public |
| Grafana Dashboard | `http://localhost:3000` | `admin` / `admin123` |
| Elasticsearch | `http://localhost:9200` | Public (single-node dev) |
| Kibana | `http://localhost:5601` | Public (dev mode) |
| Jenkins (opsional CI lokal) | `http://localhost:8081` | Password awal dari container log |
| SonarQube (opsional SAST lokal) | `http://localhost:9001` | `admin` / `admin` |

---

## Persiapan Awal

Salin file environment sebelum menjalankan stack:

```powershell
Copy-Item .env.example .env
```

Edit nilai `DB_PASSWORD`, `JWT_SECRET`, dan `GRAFANA_PASSWORD` di `.env` (minimal 16 karakter untuk `JWT_SECRET`).

---

## Pengujian Komponen (a): Repository & Version Control

1. Buat repository publik di GitHub dengan prefiks kelompok, contoh: `nutech-kelompokA`.
2. Inisialisasi Git & branch GitFlow:
   ```powershell
   git init
   git add .
   git commit -m "chore: initial MeetSpace app and DevOpsSec pipeline setup"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/nutech-kelompokA.git
   git push -u origin main

   git checkout -b develop
   git push -u origin develop
   ```
3. Pastikan setiap anggota kelompok (7–9 orang) membuat branch `feature/<nama-fitur>` masing-masing, melakukan minimal **5 commit bermakna** (bukan merge commit), lalu membuat Pull Request ke `develop`.
4. Aktifkan **Branch Protection Rules** di GitHub (`Settings > Branches > Add rule`) untuk `main` dan `develop`:
   - Centang **Require a pull request before merging** → **Require approvals: 1**
   - Centang **Require status checks to pass before merging**
   - Nonaktifkan force push & direct push ke branch utama
5. **Screenshot untuk laporan:** halaman repo publik, branch list (`main`, `develop`, `feature/*`, `hotfix/*`), Branch Protection Rules, dan halaman `Insights > Contributors` (bukti ≥ 5 commit/anggota).

---

## Pengujian Komponen (e): Multi-Stage Docker & Docker Compose

### 1. Verifikasi Ukuran Image Multi-Stage (Builder vs Production)
```powershell
docker build --target frontend-builder -t meetspace-app:builder .
docker build --target production -t meetspace-app:1.0.0 .
docker images meetspace-app
```
> **Bukti laporan:** Screenshot output `docker images` yang menunjukkan ukuran `meetspace-app:1.0.0` jauh lebih kecil daripada `meetspace-app:builder`.

### 2. Verifikasi Keamanan Image Production (Non-root, tidak ada tool build/source frontend)
```powershell
docker run --rm --entrypoint sh meetspace-app:1.0.0 -c "whoami; ls -la /app"
```
Output yang diharapkan: `appuser` (non-root) dan hanya berisi `node_modules`, `package.json`, `src`, dan `public`.

### 3. Jalankan Stack Aplikasi + Monitoring
```powershell
docker compose up -d --build
docker compose ps
```
Tunggu ±30–45 detik hingga **seluruh container berstatus `healthy` tanpa intervensi manual**.

### 4. Uji Fungsionalitas Aplikasi & REST API
1. Buka `http://localhost:8080` di browser.
2. Login sebagai Admin (`admin@meetspace.id` / `Admin@12345`).
3. Uji fitur:
   - Dashboard KPI & Agenda Mendatang
   - Filter Ruang Meeting (search, lantai, kapasitas)
   - Buat Booking baru (verifikasi muncul di Jadwal Harian & Reservasi Saya)
   - **Uji Anti Double-Booking:** coba booking ruang & jam yang sama → harus muncul error konflik `409`!
   - Panel **Admin Ruang**: tambah / edit / ubah status maintenance
   - Verifikasi `/health`:
     ```powershell
     curl http://localhost:8080/health
     ```
     Response harus `HTTP 200` dengan `"status": "healthy"`.

---

## Pengujian Unit & Integration Test + Coverage (≥ 70%)

Jalankan test suite di dalam container Node 20 (bahkan tanpa perlu install Node.js di host Windows):

```powershell
docker run --rm -v "${PWD}/backend:/app" -w /app node:20-alpine sh -c "npm install --no-audit --no-fund && npm test"
```

> **Bukti laporan:** Screenshot tabel coverage Jest di terminal yang menampilkan Lines, Branches, Functions, dan Statements **≥ 70%**, serta file `backend/coverage/lcov.info`.

---

## Pengujian Komponen (b) & (d): CI/CD Jenkins + SonarQube

### 1. Jalankan Jenkins & SonarQube Lokal (Opsional jika belum ada VPS)
```powershell
docker compose -f docker-compose.ci.yml up -d
docker exec meetspace-jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```
- Jenkins: `http://localhost:8081`
- SonarQube: `http://localhost:9001` (login awal `admin` / `admin`)

### 2. Konfigurasi SonarQube Quality Gate
Di SonarQube → **Quality Gates > Create** (`MeetSpace-Gate`):
- **New Bugs / Blocker & Critical Issues**: `0`
- **Coverage on New Code**: `>= 70%`
- **Duplicated Lines (%)**: `< 15%`

Generate token di **My Account > Security > Generate Tokens**, lalu simpan di Jenkins Credentials.

### 3. Konfigurasi Jenkins Pipeline & Credentials
Install plugin: `SonarQube Scanner`, `Pipeline`, `GitHub`, `Workspace Cleanup`.
Tambahkan Credentials di Jenkins (`Manage Jenkins > Credentials`):
- `meetspace-notify-webhook` (Secret text): URL Webhook Discord/Slack
- `ansible-vault-password` (Secret file): file password Ansible Vault

Buat job **Multibranch Pipeline** mengarah ke repository GitHub Anda (`Jenkinsfile`).

### 4. Demonstrasi Quality Gate Gagal (Wajib di Soal!)
1. Tambahkan kode bermasalah sementara di branch `feature/demo-qg-fail` (contoh: duplikasi fungsi panjang atau kode bug kritikal / turunkan coverage).
2. Trigger pipeline Jenkins → **Stage 3 (Unit Test)** atau **Stage 4 (SAST via SonarQube)** harus otomatis **FAILED** dan menghentikan pipeline.
3. Ambil screenshot pipeline merah + laporan SonarQube.
4. Perbaiki kode tersebut, push ulang → pipeline menjadi **SUCCESS (hijau)**.

### 5. Konfigurasi GitHub Webhook
Di GitHub repo → `Settings > Webhooks > Add webhook`:
- Payload URL: `https://<URL-JENKINS>/github-webhook/` (gunakan `ngrok` atau Cloudflare Tunnel jika Jenkins lokal)
- Content type: `application/json`
- Events: **Pushes** dan **Pull requests**

---

## Pengujian Komponen (c): Configuration Management dengan Ansible

> Di Windows, jalankan Ansible dari **WSL2 (Ubuntu)** atau server Linux target.

```bash
cd ansible
# 1. Buat vault.yml terenkripsi (JANGAN simpan plaintext di repo!)
cp group_vars/all/vault.yml.example group_vars/all/vault.yml
nano group_vars/all/vault.yml
ansible-vault encrypt group_vars/all/vault.yml

# 2. Validasi sintaks playbook
ansible-playbook --syntax-check provision.yml
ansible-playbook --syntax-check deploy.yml

# 3. Uji provisioning (jalankan 2x untuk membuktikan idempotent!)
ansible-playbook provision.yml -i inventory/staging/hosts.ini
ansible-playbook provision.yml -i inventory/staging/hosts.ini

# 4. Uji deployment staging & production
ansible-playbook deploy.yml -i inventory/staging/hosts.ini --ask-vault-pass -e "app_version=1.0.0"
```

> **Bukti laporan:** Screenshot hasil kedua eksekusi playbook (`failed=0`, run kedua menunjukkan `changed=0` atau idempotent), isi terenkripsi `vault.yml` (`$ANSIBLE_VAULT;1.1;AES256`), dan perbedaan `group_vars/staging.yml` vs `group_vars/production.yml`.

---

## Pengujian Komponen (f): Monitoring Prometheus, Alertmanager & Grafana

1. Buka Prometheus: `http://localhost:9090/targets`
   - Pastikan **semua 5 target** berstatus **UP**: `prometheus`, `meetspace-app`, `nginx`, `node-exporter`, `cadvisor`.
2. Buka Prometheus Alerts: `http://localhost:9090/alerts`
   - Pastikan **5 alert rules** terdaftar: `ServiceDown`, `HighCPUUsage`, `HighMemoryUsage`, `DiskSpaceCritical`, `HighHTTPErrorRate`.
3. Buka Grafana: `http://localhost:3000` (login `admin` / `admin123`).
   - Dashboard **"MeetSpace — DevOpsSec Infrastructure & App Monitoring"** otomatis ter-provisioning dengan **9 panel**:
     1. Service Uptime / Availability
     2. CPU Usage per Container
     3. Memory Usage per Container
     4. Disk I/O Throughput
     5. HTTP Request Rate (req/s)
     6. HTTP Error Rate (4xx & 5xx)
     7. Response Time Percentiles (p50/p95/p99)
     8. Active Connections (App & Nginx)
     9. Available Meeting Rooms (custom app metric)
4. Generate traffic agar grafik terlihat hidup saat demo:
   ```powershell
   1..40 | ForEach-Object { curl.exe -s http://localhost:8080/health > $null }
   ```
5. **Simulasi Skenario Kegagalan Live (`ServiceDown` Alert):**
   ```powershell
   docker stop meetspace-app
   ```
   - Tunggu ±1 menit → refresh `http://localhost:9090/alerts` → alert **`ServiceDown`** berubah menjadi **FIRING**!
   - Cek `http://localhost:9093` (Alertmanager) untuk bukti alert masuk dan terkirim ke receiver webhook.
   - Nyalakan kembali:
     ```powershell
     docker start meetspace-app
     ```

---

## Pengujian Komponen (g): Manajemen Log Terpusat (ELK Stack)

### 1. Jalankan Stack Lengkap (Core + Monitoring + ELK)
Pastikan RAM Docker Desktop memadai (disarankan minimal 6–8 GB):
```powershell
docker compose -f docker-compose.yml -f docker-compose.elk.yml up -d
```

### 2. Hasilkan Log Aplikasi & Nginx
```powershell
1..15 | ForEach-Object {
  curl.exe -s http://localhost:8080/health > $null
  curl.exe -s http://localhost:8080/api/v1/tidak-ada > $null
}
```

### 3. Verifikasi Data Masuk ke Elasticsearch (`GET /_cat/indices`)
```powershell
curl.exe "http://localhost:9200/_cat/indices?v"
```
> **Bukti laporan:** Pastikan muncul indeks terpisah `nginx-logs-YYYY.MM.DD` dan `app-logs-YYYY.MM.DD` dengan `docs.count > 0`!

### 4. Buat Dashboard & Alert di Kibana (`http://localhost:5601`)
1. Masuk ke **Stack Management > Data Views** → buat 2 data view:
   - `nginx-logs-*` (Time field: `@timestamp`)
   - `app-logs-*` (Time field: `@timestamp`)
2. Masuk ke **Analytics > Dashboard > Create dashboard** dan tambahkan **5 visualisasi wajib**:
   1. **Pie chart** distribusi HTTP status code (`status_code` dari `nginx-logs-*`)
   2. **Line chart** request per menit (`@timestamp` count dari `nginx-logs-*`)
   3. **Bar chart** top 10 URL terbanyak diakses (`request_url.keyword` dari `nginx-logs-*`)
   4. **Data table** error log level `ERROR`/`WARN` beserta timestamp (`log_level` + `message` dari `app-logs-*`)
   5. **Metric tile** total request 24 jam terakhir (`Count` dari `nginx-logs-*`)
3. Buat **1 Kibana Alert** (`Stack Management > Rules > Create rule` → **Log threshold** / **Elasticsearch query**):
   - Index: `app-logs-*`
   - Kondisi: `log_level: "ERROR"` **melebihi 10 entri dalam 5 menit terakhir**
   - Action: webhook Discord/Slack atau server log.

---

## Template Tabel Analisis Keamanan & Remediasi (Untuk Bab 5 Laporan)

Berikut 3+ praktik keamanan nyata yang sudah diterapkan pada MeetSpace dan dapat Anda dokumentasikan sebagai bukti remediasi SonarQube / SAST:

| No | Kategori Temuan | Kondisi Awal (Sebelum Remediasi) | Tindakan Remediasi | File Bukti |
| --- | --- | --- | --- | --- |
| 1 | Credential & Secret Management | Risiko hardcoded JWT secret & password DB di source code | Menggunakan environment variable wajib + validasi `validateProductionConfig()` + Ansible Vault | `backend/src/config/env.js`, `ansible/group_vars/all/vault.yml.example` |
| 2 | SQL Injection Prevention | Potensi query string concatenation | Seluruh query PostgreSQL menggunakan *parameterized queries* (`$1, $2, ...`) + validasi schema `zod` | `backend/src/services/*.js`, `backend/src/validators/schemas.js` |
| 3 | Missing Security Headers & Brute-Force | API tanpa header proteksi & rate limit login | Menambahkan `helmet()`, CORS terkontrol, dan `express-rate-limit` pada endpoint `/api/v1/auth/*` | `backend/src/app.js`, `backend/src/routes/authRoutes.js` |
| 4 | Container Privilege Escalation | Container default berjalan sebagai `root` | Multi-stage Dockerfile menggunakan user non-root `appuser` (UID 1001) & image minimal `node:20-alpine` | `Dockerfile` |
| 5 | Sensitive Error Leakage | Error stack trace dapat bocor ke client di production | Error handler global menyembunyikan stack trace ketika `NODE_ENV=production` | `backend/src/middleware/errorHandler.js` |
