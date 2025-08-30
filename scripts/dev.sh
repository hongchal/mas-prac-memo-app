#!/bin/bash

# Helm 개발 스크립트
# 사용법: ./scripts/dev.sh [build|deploy|test|clean|smart-deploy]

set -e

RELEASE_NAME="msa-memo"
NAMESPACE="msa-prac-memo"

echo "🚀 MSA Memo App - Helm Development Script"

# 이미지 존재 여부 확인 함수
check_image_exists() {
    local image_name=$1
    docker images --format "table {{.Repository}}:{{.Tag}}" | grep -q "$image_name" && return 0 || return 1
}

# 필요한 이미지들
IMAGES=(
    "msa_prac-auth-service:latest"
    "msa_prac-user-service:latest"
    "msa_prac-note-service:latest"
    "msa_prac-frontend:latest"
)

case "$1" in
    "build")
        echo "📦 Building Docker images..."
        docker build -t msa_prac-auth-service:latest services/auth-service/
        docker build -t msa_prac-user-service:latest services/user-service/
        docker build -t msa_prac-note-service:latest services/note-service/
        docker build -t msa_prac-frontend:latest frontend/
        echo "✅ Build completed!"
        ;;
    
    "deploy")
        echo "🚀 Deploying to Kubernetes..."
        helm upgrade --install $RELEASE_NAME helm/msa-memo-app --namespace $NAMESPACE
        echo "✅ Deployment completed!"
        ;;
    
    "smart-deploy")
        echo "🧠 Smart deployment - checking images..."
        
        # 필요한 이미지 확인
        missing_images=()
        for image in "${IMAGES[@]}"; do
            if ! check_image_exists "$image"; then
                missing_images+=("$image")
            fi
        done
        
        # 누락된 이미지가 있으면 빌드
        if [ ${#missing_images[@]} -gt 0 ]; then
            echo "⚠️  Missing images: ${missing_images[*]}"
            echo "📦 Building missing images..."
            ./scripts/dev.sh build
        else
            echo "✅ All required images exist!"
        fi
        
        # 배포
        echo "🚀 Deploying to Kubernetes..."
        helm upgrade --install $RELEASE_NAME helm/msa-memo-app --namespace $NAMESPACE
        echo "✅ Smart deployment completed!"
        ;;
    
    "test")
        echo "🧪 Starting port forwarding for testing..."
        echo "Frontend: http://localhost:3000"
        echo "Auth Service: http://localhost:8000"
        echo "User Service: http://localhost:8001"
        echo "Note Service: http://localhost:8002"
        echo ""
        echo "Press Ctrl+C to stop port forwarding"
        
        # 포트 포워딩 시작
        kubectl port-forward service/$RELEASE_NAME-msa-memo-app-frontend 3000:80 &
        kubectl port-forward service/$RELEASE_NAME-msa-memo-app-auth-service 8000:8000 &
        kubectl port-forward service/$RELEASE_NAME-msa-memo-app-user-service 8001:8001 &
        kubectl port-forward service/$RELEASE_NAME-msa-memo-app-note-service 8002:8002 &
        
        # 모든 백그라운드 프로세스 종료 대기
        wait
        ;;
    
    "clean")
        echo "🧹 Cleaning up..."
        helm uninstall $RELEASE_NAME --namespace $NAMESPACE
        echo "✅ Cleanup completed!"
        ;;
    
    "full")
        echo "🔄 Full development cycle..."
        ./scripts/dev.sh build
        ./scripts/dev.sh deploy
        sleep 10
        ./scripts/dev.sh test
        ;;
    
    "check-images")
        echo "🔍 Checking required images..."
        all_exist=true
        for image in "${IMAGES[@]}"; do
            if check_image_exists "$image"; then
                echo "✅ $image"
            else
                echo "❌ $image (missing)"
                all_exist=false
            fi
        done
        
        if [ "$all_exist" = true ]; then
            echo "🎉 All images are ready for deployment!"
        else
            echo "⚠️  Some images are missing. Run './scripts/dev.sh build' to build them."
        fi
        ;;
    
    *)
        echo "Usage: $0 {build|deploy|smart-deploy|test|clean|full|check-images}"
        echo ""
        echo "Commands:"
        echo "  build        - Build all Docker images"
        echo "  deploy       - Deploy to Kubernetes using Helm"
        echo "  smart-deploy - Check images and build if needed, then deploy"
        echo "  test         - Start port forwarding for testing"
        echo "  clean        - Remove Helm release"
        echo "  full         - Build, deploy, and test"
        echo "  check-images - Check if all required images exist"
        exit 1
        ;;
esac
