// my-corner — build and deploy on ai_dev (192.168.210.100).
//
// One-time Jenkins setup:
//   1. Credentials → add a "Secret file" with id `my-corner-env-dev` containing .env.prod.
//   2. New Pipeline job "my-corner", "Pipeline script from SCM":
//      https://github.com/faker6996/my-corner.git, credentials `bachtv_github`, branch */main, script path Jenkinsfile.
//
// Public URL: https://bachtv.aistudio.com.vn (host nginx :8083 → 127.0.0.1:3006)

pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '20'))
    timeout(time: 30, unit: 'MINUTES')
  }

  environment {
    APP_NAME       = 'my-corner'
    IMAGE          = "my-corner:${env.BUILD_NUMBER}"
    IMAGE_LATEST   = 'my-corner:latest'
    DEPLOY_PORT    = '3006'
    DOCKER_NETWORK = 'network_default'   // shared Postgres (inf_vn_db) and Redis (redis)
    UPLOAD_DIR     = '/mnt/inf_storage/bachtv/my-corner/uploads'  // owned by uid 1001
  }

  stages {
    stage('Build image') {
      steps {
        sh 'docker build --pull -t "$IMAGE" -t "$IMAGE_LATEST" .'
      }
    }

    stage('Migrate database') {
      steps {
        withCredentials([file(credentialsId: 'my-corner-env-dev', variable: 'ENV_FILE')]) {
          // schema.sql is idempotent; numbered migrations run once.
          sh '''
            docker run --rm \
              --network "$DOCKER_NETWORK" \
              --env-file "$ENV_FILE" \
              "$IMAGE" node scripts/db-migrate.mjs
          '''
        }
      }
    }

    stage('Deploy') {
      steps {
        withCredentials([file(credentialsId: 'my-corner-env-dev', variable: 'ENV_FILE')]) {
          sh '''
            set -eu
            docker rm -f "$APP_NAME" >/dev/null 2>&1 || true
            docker run -d \
              --name "$APP_NAME" \
              --restart unless-stopped \
              --network "$DOCKER_NETWORK" \
              --env-file "$ENV_FILE" \
              -p "127.0.0.1:${DEPLOY_PORT}:3000" \
              -v "${UPLOAD_DIR}:/app/data/uploads" \
              --memory 768m \
              "$IMAGE"
          '''
        }
      }
    }

    stage('Healthcheck') {
      steps {
        sh '''
          for i in $(seq 1 30); do
            if curl -fsS "http://127.0.0.1:${DEPLOY_PORT}/api/health" >/dev/null; then
              echo "Healthy"
              exit 0
            fi
            sleep 2
          done
          echo "Healthcheck failed"
          docker logs --tail=200 "$APP_NAME" || true
          exit 1
        '''
      }
    }

    stage('Cleanup') {
      steps {
        // Keep the running image and :latest; drop older builds of this app.
        sh '''
          docker images my-corner --format '{{.Repository}}:{{.Tag}}' \
            | grep -vE ":(latest|${BUILD_NUMBER})$" \
            | xargs -r docker rmi >/dev/null 2>&1 || true
          docker image prune -f >/dev/null 2>&1 || true
        '''
      }
    }
  }

  post {
    success { echo 'Deployed: https://bachtv.aistudio.com.vn' }
    failure { sh 'docker logs --tail=100 "$APP_NAME" || true' }
  }
}
