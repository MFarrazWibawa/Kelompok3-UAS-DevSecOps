\# Dokumentasi Pipeline CI/CD \& SAST (MeetSpace)



Dokumen ini menjelaskan alur \*\*Continuous Integration / Continuous Deployment (CI/CD)\*\* dan pengujian keamanan statis (\*\*SAST\*\*) pada aplikasi \*\*MeetSpace\*\* menggunakan \*\*Jenkins\*\*, \*\*Jest\*\*, dan \*\*SonarQube/SonarCloud\*\*.



\## 1. Komponen Utama

\* \*\*`Jenkinsfile`\*\*: Mendefinisikan tahapan pipeline otomatis mulai dari checkout kode, pengujian, analisis keamanan, build image, hingga deployment.

\* \*\*`docker-compose.ci.yml`\*\*: Konfigurasi layanan pendukung CI/CD (seperti Jenkins dan SonarQube) untuk lingkungan server/lokal.

\* \*\*`sonar-project.properties`\*\*: Konfigurasi pemindaian kode sumber dan lokasi laporan coverage (`backend/coverage/lcov.info`).

\* \*\*Unit Test (`backend/tests/`)\*\*: Pengujian otomatis menggunakan Jest untuk memastikan fungsi utama aplikasi berjalan sesuai ekspektasi.



\## 2. Alur Tahapan Pipeline

1\. \*\*Checkout\*\*: Mengambil kode terbaru dari repository GitHub.

2\. \*\*Install Dependencies\*\*: Menjalankan `npm install` pada direktori `backend`.

3\. \*\*Unit Test \& Coverage (Jest)\*\*: Menjalankan `npm test` (`jest --runInBand --coverage`). Target minimal coverage adalah \*\*70%\*\*.

4\. \*\*SAST \& Quality Gate (SonarQube/SonarCloud)\*\*: Memindai potensi \*bug\*, \*vulnerability\*, dan \*code smell\* serta memverifikasi status \*\*Quality Gate\*\*.

5\. \*\*Build \& Security Scan\*\*: Membangun Docker image dengan user non-root (`appuser`) dan memeriksa kepatuhan kebijakan keamanan.

6\. \*\*Deploy \& Health Check\*\*: Melakukan deployment ke environment target disertai \*health check\* dan mekanisme \*\*rollback otomatis\*\* jika gagal.



\## 3. Hasil Pengujian Terakhir

\* \*\*Status Jest:\*\* 4/4 Test Suites lulus (\*\*37/37 tests passed\*\*).

\* \*\*Code Coverage:\*\*

&#x20; \* Statements: \*\*91.79%\*\*

&#x20; \* Branch: \*\*72.8%\*\*

&#x20; \* Functions: \*\*98.24%\*\*

&#x20; \* Lines: \*\*91.75%\*\*

\* \*\*Temuan Keamanan (`npm audit`):\*\* 1 \*high severity vulnerability\* pada dependensi `zod` (`GHSA-mrhx-c7xc-m3w5`).

\* \*\*Bukti Screenshot:\*\*

&#x20; \* `docs/screenshots/ci/jest-coverage.png`

&#x20; \* `docs/screenshots/ci/npm-audit.png`

\* \*\*Dokumentasi Remediasi:\*\* `docs/remediasi-keamanan.md`

