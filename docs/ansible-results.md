# Hasil Pengujian Configuration Management (Ansible) — Bagian 4

Dokumentasi ini merangkum hasil verifikasi, pengujian *idempotency*, keamanan *vault*, dan *deployment* aplikasi MeetSpace menggunakan Ansible pada lingkungan lokal (WSL2 Ubuntu).

## 1. Lingkungan & Konektivitas Ansible
* **Metode Eksekusi:** Local connection (`-c local`)
* **Hasil:** `ansible --version` dan modul `ping` berjalan normal tanpa error.
* **Bukti Screenshot:**
  * ![Ansible Version & Ping](screenshots/ansible/ansible-version-ping.png)

## 2. Keamanan Konfigurasi (Ansible Vault)
* File variabel sensitif telah dienkripsi menggunakan **Ansible Vault** dengan header `$ANSIBLE_VAULT;1.1;AES256`.
* Eksekusi playbook menggunakan flag `--ask-vault-pass`.

## 3. Uji Idempotency `provision.yml`
Playbook `provision.yml` dijalankan dua kali berturut-turut untuk memastikan tidak ada perubahan berulang (*idempotent*):

| Eksekusi | `ok` | `changed` | `unreachable` | `failed` | Keterangan |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **Run 1** | 13 | 7 | 0 | 0 | Instalasi awal dependensi (Docker, Python SDK, direktori) |
| **Run 2** | 13 | 0 | 0 | 0 | Tidak ada perubahan ulang (*idempotent* tervalidasi) |

* **Bukti Screenshot:**
  * ![Provision Run 1](screenshots/ansible/provision-run1.png)
  * ![Provision Run 2](screenshots/ansible/provision-run2.png)

## 4. Perbandingan Variabel (`diff`) Staging vs Production
Perintah `diff -u group_vars/staging.yml group_vars/production.yml` mengonfirmasi pemisahan konfigurasi antar environment:
* `deploy_env`: `staging` vs `production`
* `app_port`: `8080` vs `80`
* `db_name`: `meetspace_staging_db` vs `meetspace_prod_db`
* `log_level`: `debug` vs `info`
* `cors_origin`: `http://staging.meetspace.local:8080` vs `https://meetspace.nutech.id`
* **Bukti Screenshot:**
  * ![Diff Staging vs Production](screenshots/ansible/diff-staging-prod.png)

## 5. Hasil Deployment (`deploy.yml`)
Stack MeetSpace (`meetspace-app:1.0.0`, PostgreSQL, Nginx, Prometheus, Grafana, Alertmanager, Node Exporter, cAdvisor) berhasil dijalankan di kedua environment:

| Environment | Port | Versi | Health Check | `PLAY RECAP` |
| :--- | :---: | :---: | :---: | :--- |
| **Staging** | `8080` | `1.0.0` | `HTTP 200` | `ok=9 changed=2 unreachable=0 failed=0` |
| **Production** | `80` | `1.0.0` | `HTTP 200` | `ok=9 changed=1 unreachable=0 failed=0` |

* **Bukti Screenshot:**
  * ![Deploy Staging](screenshots/ansible/deploy-staging.png)
  * ![Deploy Production](screenshots/ansible/deploy-production.png)