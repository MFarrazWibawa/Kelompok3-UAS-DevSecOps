# MeetSpace — Sistem Booking Room Meeting (DevOpsSec Capstone)

[![Stack](https://img.shields.io/badge/Stack-React%20%7C%20Node.js%20%7C%20PostgreSQL-4F46E5)](#)
[![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED)](#)
[![CI/CD](https://img.shields.io/badge/CI%2FCD-Jenkins%20%7C%20SonarQube%20%7C%20Ansible-D24939)](#)
[![Observability](https://img.shields.io/badge/Monitoring-Prometheus%20%7C%20Grafana%20%7C%20ELK-005571)](#)

Aplikasi **Sistem Booking Room Meeting** full-stack yang dibangun sebagai objek proyek akhir mata kuliah **DevOpsSec (KBTI210102)** — lengkap dengan pipeline CI/CD terintegrasi, keamanan kode (SAST), konfigurasi infrastruktur otomatis, kontainerisasi multi-stage, Kubernetes manifests, monitoring real-time, dan manajemen log terpusat.

---

## Fitur Utama Aplikasi
- **Autentikasi JWT & RBAC**: Register, Login, Logout, peran `admin` dan `user` dengan password hashing `bcryptjs` dan rate limiting.
- **Dashboard Eksekutif**: Ringkasan KPI ketersediaan ruangan, agenda hari ini, tingkat okupansi, dan status real-time tiap ruang.
- **Katalog Ruang Meeting**: Pencarian & filter berdasarkan lantai, kapasitas, serta fasilitas.
- **Reservasi Anti Double-Booking**: Validasi konflik waktu tumpang-tindih dan validasi kapasitas peserta otomatis di sisi server.
- **Jadwal Harian & Reservasi Saya**: Monitoring agenda lintas ruangan serta pembatalan booking dengan kontrol kepemilikan.
- **Panel Admin**: CRUD lengkap ruang meeting dan toggle status `available` / `maintenance`.
- **Endpoint Observability**: `/health` (dependency check PostgreSQL) dan `/metrics` (Prometheus metrics + custom booking metrics).

---

## Arsitektur Sistem

```mermaid
flowchart LR
  User["Browser"] --> Nginx["Nginx Reverse Proxy\n:8080"]
  Nginx --> App["MeetSpace App\nReact + Express :4000"]
  App --> DB[("PostgreSQL 16")]
  Prom["Prometheus :9090"] --> App
  Prom --> Nginx
  Graf["Grafana :3000"] --> Prom
  AM["Alertmanager :9093"] <-- Prom
  App -.-> FB["Filebeat"] --> LS["Logstash :5044"] --> ES[("Elasticsearch :9200")] --> KB["Kibana :5601"]
```

Diagram lengkap (CI/CD pipeline & ERD database) tersedia di [docs/architecture.md](docs/architecture.md).

---

## Struktur Repository

```text
.
├── backend/                 # Express REST API, PostgreSQL schema/seed, Jest tests
├── frontend/                # React 18 + Vite + Tailwind CSS
├── nginx/                   # Reverse proxy config + /stub_status + log format
├── monitoring/
│   ├── prometheus/          # prometheus.yml & alert.rules.yml (5 alert rules)
│   ├── alertmanager/        # alertmanager.yml
│   └── grafana/provisioning/# Datasource & 9-panel dashboard YAML/JSON
├── elk/
│   ├── logstash/            # logstash.yml & logstash.conf (input, Grok filter, output)
│   └── filebeat/            # filebeat.yml (Docker autodiscover)
├── ansible/                 # provision.yml, deploy.yml, inventory, group_vars, host_vars, vault example
├── k8s/                     # Namespace, ConfigMap, Secret example, StatefulSet DB, Deployment + HPA, Ingress
├── docs/                    # Dokumentasi arsitektur & panduan pengujian lengkap
├── Dockerfile               # Multi-stage minimal production image (non-root)
├── docker-compose.yml       # Core app + PostgreSQL + Nginx + Prometheus + Grafana + Alertmanager + Exporters
├── docker-compose.elk.yml   # ELK Stack overlay (Elasticsearch, Logstash, Kibana, Filebeat)
├── docker-compose.ci.yml    # Helper Jenkins + SonarQube lokal
├── Jenkinsfile              # Declarative CI/CD pipeline (11 stages + rollback)
└── sonar-project.properties # Konfigurasi SonarQube SAST & lcov coverage
```

---

## Cara Menjalankan Proyek Lokal (Step-by-Step)

### 1. Siapkan Environment Variables
```bash
cp .env.example .env
```

### 2. Jalankan Aplikasi + Monitoring
```bash
docker compose up -d --build
```
Akses:
- Aplikasi MeetSpace: `http://localhost:8080`
- Prometheus: `http://localhost:9090`
- Alertmanager: `http://localhost:9093`
- Grafana: `http://localhost:3000` (`admin` / `admin123`)

Akun Demo Aplikasi:
- **Admin**: `admin@meetspace.id` / `Admin@12345`
- **Karyawan**: `budi@meetspace.id` / `User@12345`

### 3. Jalankan Dengan ELK Stack (Full Integrated)
```bash
docker compose -f docker-compose.yml -f docker-compose.elk.yml up -d
```
Akses:
- Elasticsearch: `http://localhost:9200/_cat/indices?v`
- Kibana: `http://localhost:5601`

### 4. Jalankan Unit & Integration Tests
```bash
cd backend && npm install && npm test
```

### 5. Cara Men-Trigger Pipeline CI/CD
1. Gunakan strategi branch **GitFlow**: buat branch `feature/<nama-fitur>` dari `develop`.
2. Push perubahan & buat **Pull Request** ke `develop` (atau dari `develop` ke `main`).
3. GitHub Webhook otomatis memicu **Jenkinsfile**:
   `Checkout → Build → Unit Test (≥70%) → SonarQube SAST → Archive Artifact → Docker Build → Deploy Staging → Health Check Staging → Production Gate (manual approval) → Deploy Production → Rollback otomatis jika gagal`.

---

## Panduan Pengujian & Penyusunan Laporan

Langkah detail pengujian per komponen **(a s.d. g)**, simulasi alert kegagalan, serta tabel remediasi keamanan tersedia di [docs/panduan-pengujian-dan-laporan.md](docs/panduan-pengujian-dan-laporan.md).
