# MeetSpace: Aplikasi Booking Ruang Rapat

Proyek UAS mata kuliah **DevOpsSec (KBTI210102)**, STT Terpadu Nurul Fikri.

MeetSpace itu aplikasi sederhana buat booking ruang rapat. Aplikasinya kami pakai sebagai bahan praktik membangun pipeline DevSecOps: dari push kode, dites, dicek keamanannya, di-deploy, sampai dipantau.


## Fitur Aplikasi

- Daftar dan login, ada dua peran: admin dan user.
- Lihat daftar ruangan, bisa dicari dan difilter.
- Booking ruangan. Jadwal yang bentrok otomatis ditolak.
- Lihat jadwal harian dan batalkan booking milik sendiri.
- Admin bisa tambah, ubah, dan hapus ruangan.

## Yang Kami Pakai

| Kebutuhan | Tools |
|---|---|
| Aplikasi | React, Node.js (Express), PostgreSQL |
| Container | Docker, Docker Compose, Nginx |
| CI/CD | Jenkins, Ansible |
| Keamanan | SonarQube, GitLeaks, Checkov, Trivy, OWASP ZAP, OPA |
| Monitoring | Prometheus, Grafana, Alertmanager |
| Log | Elasticsearch, Logstash, Kibana, Filebeat |

## Gambaran Arsitektur

```mermaid
flowchart LR
  User["Browser"] --> Nginx["Nginx :8080"]
  Nginx --> App["Aplikasi :4000"]
  App --> DB[("PostgreSQL")]
  Prom["Prometheus"] --> App
  Prom --> AM["Alertmanager"]
  Graf["Grafana"] --> Prom
  App -.-> FB["Filebeat"] --> LS["Logstash"] --> ES[("Elasticsearch")]
  KB["Kibana"] --> ES
```

Diagram yang lebih lengkap ada di [docs/architecture.md](docs/architecture.md).

## Cara Menjalankan di Laptop

Siapkan dulu Docker Desktop dan Git.

1. Salin file pengaturan, lalu ganti password di dalamnya.
   ```bash
   cp .env.example .env
   ```
2. Jalankan aplikasi dan monitoring.
   ```bash
   docker compose up -d --build
   ```
3. Cek sampai semua statusnya `healthy`.
   ```bash
   docker compose ps
   ```
4. Kalau mau sekalian dengan log (ELK):
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.elk.yml up -d
   ```

| Layanan | Alamat |
|---|---|
| Aplikasi | http://localhost:8080 |
| Prometheus | http://localhost:9090 |
| Alertmanager | http://localhost:9093 |
| Grafana | http://localhost:3000 |
| Kibana | http://localhost:5601 |

Akun contoh (khusus demo):

- Admin: `admin@meetspace.id` / `Admin@12345`
- User: `budi@meetspace.id` / `User@12345`

## Menjalankan Test

```bash
cd backend
npm install
npm test
```

## Alur Kerja Git

Kami pakai GitFlow:

- `main`: versi yang siap dipakai.
- `develop`: tempat menggabungkan pekerjaan.
- `feature/*`: fitur atau perbaikan baru, dibuat dari `develop`.
- `hotfix/*`: perbaikan darurat.

Perubahan masuk ke `develop` dan `main` lewat Pull Request dan di-review teman.

## Cara Memicu Pipeline

Push ke `develop` atau buat Pull Request ke `main`. Webhook GitHub akan memanggil Jenkins, lalu pipeline jalan berurutan:

1. Checkout dan cek rahasia bocor (GitLeaks)
2. Build
3. Unit test (coverage minimal 70%)
4. Scan kode (SonarQube)
5. Cek konfigurasi (Checkov) dan aturan Dockerfile (OPA)
6. Simpan artifact dan build image
7. Scan image (Trivy)
8. Deploy ke staging dan health check
9. Scan aplikasi yang sedang berjalan (OWASP ZAP)
10. Khusus `main`: tunggu persetujuan, deploy ke production, dan rollback kalau gagal

## Dokumen Lain

- [Arsitektur](docs/architecture.md)
- [Panduan pengujian](docs/panduan-pengujian-dan-laporan.md)

## Anggota Kelompok 3

| Nama | Tim | Komponen |
|---|---|---|
| Muhammad Farraz Wibawa | Develop lead | Jenkins CI |
| Refaldi Rahman | Develop lead | GitFlow, CD dan rollback |
| Rafan Asfa | Develop lead | Ansible |
| Nayla Aulia Nafisha| Scanning | SonarQube dan scan keamanan |
| Madu Agnia Syahdu | Monitoring | Prometheus dan Grafana |
| Dhanendra Putra Keywa | Monitoring | ELK dan Filebeat |
| Elsa Nurmaulida | Laporan | Dockerfile |
| Hani Septiani| Laporan | Docker Compose |
