// =============================================================================
// MeetSpace - Declarative CI/CD Pipeline (Jenkins)
// Covers DevOpsSec UAS Requirements (b) CI + (d) CD + Automatic Rollback
// =============================================================================

pipeline {
  agent any

  options {
    buildDiscarder(logRotator(numToKeepStr: '20'))
    timestamps()
    timeout(time: 30, unit: 'MINUTES')
    disableConcurrentBuilds()
  }

  environment {
    APP_NAME         = 'meetspace-app'
    IMAGE_TAG        = "${env.BUILD_NUMBER}"
    PREVIOUS_TAG     = "${currentBuild.previousSuccessfulBuild?.number ?: '1.0.0'}"
    STAGING_HEALTH   = 'http://staging.meetspace.local:8080/health'
    PROD_HEALTH      = 'http://prod.meetspace.local:80/health'
    SONAR_SERVER     = 'SonarQube'
    MIN_COVERAGE     = '70'
    ARTIFACT_DIR     = 'artifacts'
    NOTIFY_WEBHOOK   = credentials('meetspace-notify-webhook')
    ANSIBLE_VAULT_PW = credentials('ansible-vault-password')
  }

  stages {
    // -------------------------------------------------------------------------
    // Stage 1: Checkout Source Code
    // -------------------------------------------------------------------------
    stage('1. Checkout') {
      steps {
        checkout scm
        sh 'git log -1 --oneline'
      }
      post {
        failure {
          echo 'STAGE FAILED [1. Checkout]: Gagal mengambil source code dari repository GitHub.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 1b: Secret Scanning (GitLeaks)
    // -------------------------------------------------------------------------
    stage('1b. Secret Scan (GitLeaks)') {
      steps {
        sh '''
          set -e
          if command -v gitleaks >/dev/null 2>&1; then
            gitleaks detect --source . --config .gitleaks.toml --no-git --verbose
          else
            docker run --rm -v "$(pwd):/repo" zricethezav/gitleaks:v8.21.2 \
              detect --source /repo --config /repo/.gitleaks.toml --no-git --verbose
          fi
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [1b. GitLeaks]: Terdeteksi secret atau kredensial bocor di repository.'
        }
      }
    }
    // -------------------------------------------------------------------------
    // Stage 2: Build (Install dependencies & compile frontend/backend)
    // -------------------------------------------------------------------------
    stage('2. Build') {
      steps {
        sh '''
          set -e
          echo "==> Installing backend dependencies..."
          cd backend && npm install --no-audit --no-fund
          echo "==> Checking backend syntax..."
          node --check src/server.js
          node --check src/app.js
          cd ..

          echo "==> Installing frontend dependencies & building production bundle..."
          cd frontend && npm install --no-audit --no-fund
          npm run build
          cd ..
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [2. Build]: Instalasi dependensi atau proses build aplikasi gagal.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 3: Unit & Integration Tests (FAIL automatically if coverage < 70%)
    // -------------------------------------------------------------------------
    stage('3. Unit Test & Coverage Gate') {
      steps {
        sh '''
          set -e
          cd backend
          npm run test:ci

          node -e '
            const fs = require("fs");
            const summary = JSON.parse(fs.readFileSync("coverage/coverage-summary.json", "utf8"));
            const lines = summary.total.lines.pct;
            const branches = summary.total.branches.pct;
            const minCov = Number(process.env.MIN_COVERAGE || 70);
            console.log(`Coverage Lines: ${lines}% | Branches: ${branches}% | Threshold: ${minCov}%`);
            if (lines < minCov || branches < minCov) {
              console.error("ERROR: Coverage di bawah batas minimum 70%!");
              process.exit(1);
            }
          '
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [3. Unit Test]: Test gagal atau code coverage berada di bawah 70%.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 4: SAST via SonarQube (Quality Gate Enforcement)
    // -------------------------------------------------------------------------
    stage('4. SAST via SonarQube') {
      steps {
        script {
          withSonarQubeEnv("${env.SONAR_SERVER}") {
            sh '''
              set -e
              npx --yes sonar-scanner \
                -Dsonar.projectKey=meetspace-booking-app \
                -Dsonar.projectVersion=${IMAGE_TAG}
            '''
          }
          timeout(time: 5, unit: 'MINUTES') {
            def qg = waitForQualityGate()
            if (qg.status != 'OK') {
              error "SonarQube Quality Gate GAGAL! Status: ${qg.status}. Perbaiki bug BLOCKER/CRITICAL, coverage (<70%), atau duplikasi (>=15%)."
            }
          }
        }
      }
      post {
        failure {
          echo 'STAGE FAILED [4. SAST via SonarQube]: Quality Gate tidak lulus. Pipeline dihentikan otomatis.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 4b: IaC & Dockerfile Security Scan (Checkov)
    // -------------------------------------------------------------------------
    stage('4b. IaC Scan (Checkov)') {
      steps {
        sh '''
          set -e
          if command -v checkov >/dev/null 2>&1; then
            checkov -f Dockerfile -f docker-compose.yml -d k8s/ --quiet --compact
          else
            docker run --rm -v "$(pwd):/src" bridgecrew/checkov:latest \
              -f /src/Dockerfile -f /src/docker-compose.yml -d /src/k8s/ --quiet --compact
          fi
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [4b. Checkov]: Ditemukan pelanggaran konfigurasi keamanan IaC/Dockerfile.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 4c: Policy as Code Check (OPA / Conftest)
    // -------------------------------------------------------------------------
    stage('4c. Policy Check (OPA)') {
      steps {
        sh '''
          set -e
          if command -v conftest >/dev/null 2>&1; then
            conftest test Dockerfile -p policy/
          else
            docker run --rm -v "$(pwd):/project" openpolicyagent/conftest:latest \
              test /project/Dockerfile -p /project/policy/
          fi
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [4c. OPA]: Dockerfile tidak memenuhi aturan di policy/dockerfile.rego.'
        }
      }
    }
    // -------------------------------------------------------------------------
    // Stage 5: Archive Build Artifact & Reports
    // -------------------------------------------------------------------------
    stage('5. Archive Artifact') {
      steps {
        sh '''
          set -e
          rm -rf ${ARTIFACT_DIR}
          mkdir -p ${ARTIFACT_DIR}
          tar -czf ${ARTIFACT_DIR}/meetspace-build-${IMAGE_TAG}.tar.gz \
            Dockerfile \
            docker-compose.yml \
            nginx/ \
            backend/package.json \
            backend/src/ \
            frontend/dist/
          cp -r backend/coverage ${ARTIFACT_DIR}/coverage-report
        '''
        archiveArtifacts artifacts: "${ARTIFACT_DIR}/**", fingerprint: true, allowEmptyArchive: false
      }
      post {
        failure {
          echo 'STAGE FAILED [5. Archive Artifact]: Gagal mengemas atau mengarsipkan artifact build.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 6: Build Multi-Stage Docker Image
    // -------------------------------------------------------------------------
    stage('6. Docker Build') {
      steps {
        sh '''
          set -e
          docker build --target frontend-builder -t ${APP_NAME}:builder-${IMAGE_TAG} .
          docker build --target production -t ${APP_NAME}:${IMAGE_TAG} -t ${APP_NAME}:latest .
          echo "==> Image size comparison (builder vs production):"
          docker images --format "table {{.Repository}}:{{.Tag}}\t{{.Size}}" | grep ${APP_NAME}
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [6. Docker Build]: Gagal membangun image Docker multi-stage.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 6b: Container Image Vulnerability Scan (Trivy)
    // -------------------------------------------------------------------------
    stage('6b. Container Scan (Trivy)') {
      steps {
        sh '''
          set -e
          if command -v trivy >/dev/null 2>&1; then
            trivy image --exit-code 1 --severity HIGH,CRITICAL --no-progress ${APP_NAME}:${IMAGE_TAG}
          else
            docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
              aquasec/trivy:0.57.1 image --exit-code 1 --severity HIGH,CRITICAL --no-progress ${APP_NAME}:${IMAGE_TAG}
          fi
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [6b. Trivy]: Ditemukan kerentanan HIGH/CRITICAL pada image Docker.'
        }
      }
    }
    // -------------------------------------------------------------------------
    // Stage 7: Deploy Staging via Ansible
    // -------------------------------------------------------------------------
    stage('7. Deploy Staging') {
      steps {
        sh '''
          set -e
          cd ansible
          ansible-playbook deploy.yml \
            -i inventory/staging/hosts.ini \
            --vault-password-file "${ANSIBLE_VAULT_PW}" \
            -e "app_version=${IMAGE_TAG}"
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [7. Deploy Staging]: Eksekusi ansible-playbook deploy.yml ke staging gagal.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 8: Health Check Staging (3 retries x 30s delay)
    // -------------------------------------------------------------------------
    stage('8. Health Check Staging') {
      steps {
        sh '''
          set -e
          MAX_RETRIES=3
          DELAY=30
          for i in $(seq 1 $MAX_RETRIES); do
            STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${STAGING_HEALTH}" || echo "000")
            echo "Attempt ${i}/${MAX_RETRIES} -> HTTP ${STATUS}"
            if [ "$STATUS" -eq 200 ]; then
              echo "Staging health check PASSED."
              exit 0
            fi
            if [ "$i" -lt "$MAX_RETRIES" ]; then
              echo "Retrying in ${DELAY} seconds..."
              sleep $DELAY
            fi
          done
          echo "ERROR: Staging health check FAILED after ${MAX_RETRIES} attempts!"
          exit 1
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [8. Health Check Staging]: Endpoint /health tidak merespons HTTP 200 setelah 3x percobaan.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 8b: Dynamic Application Security Testing (OWASP ZAP Baseline)
    // -------------------------------------------------------------------------
    stage('8b. DAST Scan (OWASP ZAP)') {
      steps {
        sh '''
          set -e
          mkdir -p ${ARTIFACT_DIR}
          STAGING_BASE=$(echo "${STAGING_HEALTH}" | sed 's|/health$||')
          docker run --rm --network host -v "$(pwd)/${ARTIFACT_DIR}:/zap/wrk/:rw" \
            ghcr.io/zaproxy/zaproxy:stable zap-baseline.py \
            -t "${STAGING_BASE}" -r zap-report.html -I
        '''
        archiveArtifacts artifacts: "${ARTIFACT_DIR}/zap-report.html", allowEmptyArchive: true
      }
      post {
        failure {
          echo 'STAGE FAILED [8b. OWASP ZAP]: Pemindaian DAST terhadap staging gagal.'
        }
      }
    }
    // -------------------------------------------------------------------------
    // Stage 9: Manual Production Approval Gate
    // -------------------------------------------------------------------------
    stage('9. Production Gate') {
      when {
        branch 'main'
      }
      steps {
        script {
          input(
            message: "Deploy MeetSpace versi ${env.IMAGE_TAG} ke PRODUCTION?",
            ok: 'Approve & Deploy',
            submitterParameter: 'APPROVED_BY'
          )
        }
      }
      post {
        failure {
          echo 'STAGE FAILED [9. Production Gate]: Approval manual ditolak atau waktu tunggu habis.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 10: Deploy Production & Health Check (with Automatic Rollback)
    // -------------------------------------------------------------------------
    stage('10. Deploy Production') {
      when {
        branch 'main'
      }
      steps {
        script {
          try {
            sh '''
              set -e
              cd ansible
              ansible-playbook deploy.yml \
                -i inventory/production/hosts.ini \
                --vault-password-file "${ANSIBLE_VAULT_PW}" \
                -e "app_version=${IMAGE_TAG}"
            '''
            sh '''
              set -e
              MAX_RETRIES=3
              DELAY=30
              for i in $(seq 1 $MAX_RETRIES); do
                STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${PROD_HEALTH}" || echo "000")
                echo "Production Health Check ${i}/${MAX_RETRIES} -> HTTP ${STATUS}"
                if [ "$STATUS" -eq 200 ]; then
                  echo "Production deployment verified healthy!"
                  exit 0
                fi
                if [ "$i" -lt "$MAX_RETRIES" ]; then
                  sleep $DELAY
                fi
              done
              exit 1
            '''
            env.DEPLOY_FAILED = 'false'
          } catch (err) {
            env.DEPLOY_FAILED = 'true'
            echo "Production deploy/health check failed: ${err.message}. Memicu stage Rollback..."
            catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') { error "Production deployment gagal, memicu rollback otomatis." }
          }
        }
      }
      post {
        failure {
          echo 'STAGE FAILED [10. Deploy Production]: Deploy atau health check production gagal.'
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 11: Automatic Rollback to Previous Stable Version
    // -------------------------------------------------------------------------
    stage('11. Rollback Production') {
      when {
        allOf {
          branch 'main'
          expression { return env.DEPLOY_FAILED == 'true' }
        }
      }
      steps {
        echo "Rolling back production to previous stable version: ${env.PREVIOUS_TAG}"
        sh '''
          set -e
          cd ansible
          ansible-playbook deploy.yml \
            -i inventory/production/hosts.ini \
            --vault-password-file "${ANSIBLE_VAULT_PW}" \
            -e "app_version=${PREVIOUS_TAG}"
        '''
      }
      post {
        failure {
          echo 'STAGE FAILED [11. Rollback Production]: Rollback otomatis gagal! Intervensi manual diperlukan.'
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Global Post Actions: Notification (Discord / Slack Webhook)
  // ---------------------------------------------------------------------------
  post {
    success {
      script {
        sendNotification('SUCCESS', "Pipeline *${env.JOB_NAME}* #${env.BUILD_NUMBER} (${env.BRANCH_NAME}) BERHASIL!")
      }
    }
    failure {
      script {
        sendNotification('FAILURE', "Pipeline *${env.JOB_NAME}* #${env.BUILD_NUMBER} (${env.BRANCH_NAME}) GAGAL! Cek log Jenkins: ${env.BUILD_URL}")
      }
    }
    always {
      cleanWs(deleteDirs: true, patterns: [[pattern: 'artifacts/**', type: 'EXCLUDE']])
    }
  }
}

def sendNotification(String status, String message) {
  withEnv(["NOTIFY_STATUS=${status}", "NOTIFY_MSG=${message}"]) {
    sh '''
      PAYLOAD=$(python3 -c 'import json, os; print(json.dumps({"content": "[" + os.environ["NOTIFY_STATUS"] + "] " + os.environ["NOTIFY_MSG"]}))')
      curl -s -X POST -H 'Content-Type: application/json' \
        -d "$PAYLOAD" \
        "${NOTIFY_WEBHOOK}" || echo "Notification skipped or webhook unreachable"
    '''
  }
}
