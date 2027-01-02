# Dokumentasi Bukti Pengujian ELK Stack

Folder ini berisi tangkapan layar (*screenshot*) hasil verifikasi konfigurasi logging menggunakan Elasticsearch, Logstash, Kibana, dan Filebeat.

## 1. Elasticsearch Indices (`elastic 1`)
Menampilkan daftar index log yang berhasil terbentuk dan berstatus aktif di Elasticsearch. Data log dari container aplikasi sudah masuk secara real-time melalui pipeline Filebeat dan Logstash.

## 2. Kibana Log Stream / Discover (`kibana 2`)
Menampilkan tampilan log terpusat pada menu Discover di Kibana, lengkap dengan detail timestamp, nama container, dan isi pesan log yang diformat menggunakan driver `json-file`.
## 3. Kibana Dashboard Overview (`kibana 3`)
Menampilkan visualisasi dashboard 5-panel di Kibana untuk memantau volume log, distribusi severity (info, warn, error), dan aktivitas service aplikasi secara menyeluruh.

## 4. Kibana Metrics & Log Breakdown (`kibana 4`)
Menunjukkan detail analisis tren log per waktu serta filter spesifik berdasarkan layanan/container, sehingga memudahkan proses *troubleshooting* saat terjadi kendala.
## 5. Kibana Alerting (`kibana 5`)
Menampilkan konfigurasi atau bukti notifikasi *alert* pada Kibana yang berfungsi untuk mendeteksi anomali atau lonjakan log error secara otomatis sesuai aturan pemantauan DevSecOps.
