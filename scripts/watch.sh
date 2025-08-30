#!/bin/bash

# 파일 변경 감지 및 자동 배포 스크립트
# 사용법: ./scripts/watch.sh [service-name]

set -e

RELEASE_NAME="msa-test"
NAMESPACE="default"

echo "👀 MSA Memo App - File Watch & Auto Deploy"

# 감시할 디렉토리와 파일 패턴
WATCH_DIRS=(
    "frontend/src"
    "services/auth-service/app"
    "services/user-service/app"
    "services/note-service/app"
)

# 서비스별 이미지 매핑
declare -A SERVICE_IMAGES
SERVICE_IMAGES["frontend"]="msa_prac-frontend:latest"
SERVICE_IMAGES["auth-service"]="msa_prac-auth-service:latest"
SERVICE_IMAGES["user-service"]="msa_prac-user-service:latest"
SERVICE_IMAGES["note-service"]="msa_prac-note-service:latest"

# 서비스별 빌드 디렉토리
declare -A SERVICE_BUILD_DIRS
SERVICE_BUILD_DIRS["frontend"]="frontend"
SERVICE_BUILD_DIRS["auth-service"]="services/auth-service"
SERVICE_BUILD_DIRS["user-service"]="services/user-service"
SERVICE_BUILD_DIRS["note-service"]="services/note-service"

# 특정 서비스 빌드 함수
build_service() {
    local service=$1
    local image=${SERVICE_IMAGES[$service]}
    local build_dir=${SERVICE_BUILD_DIRS[$service]}
    
    echo "📦 Building $service..."
    docker build -t "$image" "$build_dir/"
    echo "✅ $service build completed!"
}

# 전체 배포 함수
deploy_all() {
    echo "🚀 Deploying to Kubernetes..."
    helm upgrade --install $RELEASE_NAME helm/msa-memo-app --namespace $NAMESPACE
    echo "✅ Deployment completed!"
}

# 파일 변경 감지 함수
watch_and_deploy() {
    local target_service=$1
    
    echo "👀 Watching for changes..."
    echo "Target service: $target_service"
    echo "Press Ctrl+C to stop"
    echo ""
    
    # fswatch가 없으면 inotifywait 사용
    if command -v fswatch >/dev/null 2>&1; then
        # macOS용 fswatch
        fswatch -o "${WATCH_DIRS[@]}" | while read f; do
            echo "🔄 File change detected!"
            if [ -n "$target_service" ]; then
                build_service "$target_service"
            else
                echo "📦 Building all services..."
                ./scripts/dev.sh build
            fi
            deploy_all
            echo "✅ Auto-deploy completed!"
            echo ""
        done
    elif command -v inotifywait >/dev/null 2>&1; then
        # Linux용 inotifywait
        inotifywait -m -r -e modify,create,delete "${WATCH_DIRS[@]}" | while read path action file; do
            echo "🔄 File change detected: $file"
            if [ -n "$target_service" ]; then
                build_service "$target_service"
            else
                echo "📦 Building all services..."
                ./scripts/dev.sh build
            fi
            deploy_all
            echo "✅ Auto-deploy completed!"
            echo ""
        done
    else
        echo "❌ Error: Neither fswatch nor inotifywait found."
        echo "Please install one of them:"
        echo "  macOS: brew install fswatch"
        echo "  Linux: sudo apt-get install inotify-tools"
        exit 1
    fi
}

# 메인 로직
case "$1" in
    "frontend"|"auth-service"|"user-service"|"note-service")
        watch_and_deploy "$1"
        ;;
    "")
        watch_and_deploy ""
        ;;
    *)
        echo "Usage: $0 [frontend|auth-service|user-service|note-service]"
        echo ""
        echo "Examples:"
        echo "  $0                    # Watch all services"
        echo "  $0 frontend          # Watch only frontend"
        echo "  $0 auth-service      # Watch only auth service"
        exit 1
        ;;
esac
