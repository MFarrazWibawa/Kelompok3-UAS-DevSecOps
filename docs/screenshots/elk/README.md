# Dokumentasi Bukti Pengujian ELK Stack

Folder ini berisi tangkapan layar (*screenshot*) hasil verifikasi konfigurasi logging menggunakan Elasticsearch, Logstash, Kibana, dan Filebeat.

## 1. Elasticsearch Indices (`elastic 1`)
Menampilkan daftar index log yang berhasil terbentuk dan berstatus aktif di Elasticsearch. Data log dari container aplikasi sudah masuk secara real-time melalui pipeline Filebeat dan Logstash.

## 2. Kibana Log Stream / Discover (`kibana 2`)
Menampilkan tampilan log terpusat pada menu Discover di Kibana, lengkap dengan detail timestamp, nama container, dan isi pesan log yang diformat menggunakan driver `json-file`.
