# Arsitektur Sistem — MeetSpace (Sistem Booking Room Meeting)

Dokumen ini menjelaskan arsitektur teknis menyeluruh dari aplikasi **MeetSpace** serta integrasi pipeline **DevSecOps** (Komponen a s.d. g) untuk proyek akhir mata kuliah **DevOpsSec (KBTI210102)**.

## 1. Arsitektur Infrastruktur & Observability

```mermaid
flowchart LR
  User["User / Browser"] --> Nginx["Nginx Reverse Proxy\n:8080"]
  Nginx --> App["MeetSpace App\nReact + Node.js API :4000"]
  App --> DB[("PostgreSQL 16\nmeetspace_db")]

  subgraph Monitoring["Monitoring Stack"]
    Prom["Prometheus :9090"]
    AM["Alertmanager :9093"]
    Graf["Grafana :3000"]
    NE["Node Exporter :9100"]
    CA["cAdvisor :8080"]
    NXE["Nginx Exporter :9113"]
  end

  Prom -->|"/metrics"| App
  Prom --> NE
  Prom --> CA
  Prom --> NXE
  NXE -->|"/stub_status"| Nginx
  Prom -->|"Alert Rules"| AM
  AM -->|"Webhook/Email"| Notify["Discord / Slack / Email"]
  Graf --> Prom

  subgraph ELK["ELK Stack (Centralized Logging)"]
    FB["Filebeat\n(autodiscover)"]
    LS["Logstash :5044\n(Grok + JSON)"]
    ES[("Elasticsearch :9200\nnginx-logs-* & app-logs-*")]
    KB["Kibana :5601"]
  end

  Nginx -.->|"stdout access log"| FB
  App -.->|"stdout JSON log"| FB
  DB -.->|"stdout DB log"| FB
  FB --> LS
  LS --> ES
  KB --> ES
```

## 2. Alur Pipeline CI/CD End-to-End (Jenkins + SonarQube + Ansible)

```mermaid
flowchart TD
  Dev["Developer Push / PR\n(GitFlow: feature/* -> develop -> main)"] --> GH["GitHub Repository\n(Branch Protection)"]
  GH -->|"Webhook"| J1["1. Checkout"]
  J1 --> J2["2. Build\n(Backend + React Dist)"]
  J2 --> J3["3. Unit Test & Coverage\n(Fail jika < 70%)"]
  J3 --> J4["4. SAST SonarQube\n(Quality Gate)"]
  J4 --> J5["5. Archive Artifact"]
  J5 --> J6["6. Docker Multi-Stage Build"]
  J6 --> J7["7. Deploy Staging\n(Ansible)"]
  J7 --> J8["8. Health Check Staging\n(3x retry, 30s delay)"]
  J8 --> Gate{"9. Production Gate\n(Manual Approval)"}
  Gate -->|"Approved (main)"| J10["10. Deploy Production\n& Health Check"]
  J10 -->|"Gagal"| J11["11. Automatic Rollback\n(Previous Version)"]
  J10 -->|"Sukses"| Done["Live + Monitored\n(Grafana & Kibana)"]
```

## 3. Entity-Relationship Diagram (PostgreSQL)

```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : creates
  ROOMS ||--o{ BOOKINGS : reserved_for

  USERS {
    uuid id PK
    varchar name
    varchar email UK
    text password_hash
    varchar role "user | admin"
    varchar department
    timestamptz created_at
  }

  ROOMS {
    uuid id PK
    varchar name
    varchar code UK
    varchar floor
    int capacity
    text description
    text[] facilities
    varchar accent_color
    varchar status "available | maintenance"
    timestamptz created_at
    timestamptz updated_at
  }

  BOOKINGS {
    uuid id PK
    uuid room_id FK
    uuid user_id FK
    varchar title
    text description
    timestamptz start_time
    timestamptz end_time
    int attendees
    varchar status "confirmed | cancelled"
    timestamptz created_at
    timestamptz updated_at
  }
```
