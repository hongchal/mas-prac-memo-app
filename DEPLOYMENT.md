# MSA Memo App 배포 가이드

이 문서는 MSA Memo App을 로컬 환경과 쿠버네티스 환경에 배포하는 방법을 설명합니다.

## 📋 사전 요구사항

### 로컬 개발 환경
- Docker & Docker Compose
- Node.js 18+ (프론트엔드 개발용)
- Python 3.11+ (백엔드 개발용)

### 쿠버네티스 환경
- Kubernetes 1.24+
- Helm 3.8+
- kubectl
- Ingress Controller (nginx-ingress)
- Storage Class (로컬 환경의 경우)

## 🚀 1단계: 로컬 개발 환경 배포

### 1.1 프로젝트 클론
```bash
git clone <repository-url>
cd msa-memo-app
```

### 1.2 환경 변수 설정
```bash
# .env 파일 생성 (선택사항)
cp .env.example .env
# 필요한 경우 환경 변수 수정
```

### 1.3 Docker Compose로 실행
```bash
# 모든 서비스 빌드 및 실행
docker-compose up -d --build

# 로그 확인
docker-compose logs -f

# 특정 서비스 로그 확인
docker-compose logs -f auth-service
```

### 1.4 접속 확인
- Frontend: http://localhost:3000
- Auth Service: http://localhost:8000
- User Service: http://localhost:8001
- Note Service: http://localhost:8002
- Kong Admin: http://localhost:8001

### 1.5 개발 모드 실행 (선택사항)
```bash
# 프론트엔드 개발 서버
cd frontend
npm install
npm start

# 백엔드 서비스 개발 서버
cd services/auth-service
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## 🚀 2단계: 쿠버네티스 배포

### 2.1 쿠버네티스 클러스터 준비
```bash
# Minikube 사용 시
minikube start --cpus 4 --memory 8192

# 또는 다른 쿠버네티스 클러스터
kubectl cluster-info
```

### 2.2 Ingress Controller 설치
```bash
# nginx-ingress 설치
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.2/deploy/static/provider/cloud/deploy.yaml

# 또는 Helm으로 설치
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm install ingress-nginx ingress-nginx/ingress-nginx
```

### 2.3 Docker 이미지 빌드 및 푸시
```bash
# Docker Hub에 로그인 (또는 다른 레지스트리)
docker login

# 이미지 빌드
docker build -t your-registry/msa-memo-app/auth-service:latest services/auth-service/
docker build -t your-registry/msa-memo-app/user-service:latest services/user-service/
docker build -t your-registry/msa-memo-app/note-service:latest services/note-service/
docker build -t your-registry/msa-memo-app/frontend:latest frontend/

# 이미지 푸시
docker push your-registry/msa-memo-app/auth-service:latest
docker push your-registry/msa-memo-app/user-service:latest
docker push your-registry/msa-memo-app/note-service:latest
docker push your-registry/msa-memo-app/frontend:latest
```

### 2.4 Helm 차트 배포

#### 2.4.1 values.yaml 수정
```bash
# helm/msa-memo-app/values.yaml 파일에서 이미지 레지스트리 수정
image:
  repository: your-registry/msa-memo-app
  tag: "latest"
```

#### 2.4.2 Helm 차트 설치
```bash
# 네임스페이스 생성
kubectl create namespace msa-memo-app

# Helm 차트 설치
helm install msa-memo-app ./helm/msa-memo-app -n msa-memo-app

# 또는 커스텀 values 파일 사용
helm install msa-memo-app ./helm/msa-memo-app -n msa-memo-app -f custom-values.yaml
```

### 2.5 배포 상태 확인
```bash
# Pod 상태 확인
kubectl get pods -n msa-memo-app

# 서비스 상태 확인
kubectl get services -n msa-memo-app

# Ingress 상태 확인
kubectl get ingress -n msa-memo-app

# 로그 확인
kubectl logs -f deployment/msa-memo-app-auth-service -n msa-memo-app
```

### 2.6 접속 확인
```bash
# Minikube 사용 시
minikube service msa-memo-app-frontend -n msa-memo-app

# 또는 Ingress를 통한 접속
# /etc/hosts 파일에 추가: <cluster-ip> msa-memo-app.local
# 브라우저에서 http://msa-memo-app.local 접속
```

## 🔧 3단계: 모니터링 및 로깅

### 3.1 Prometheus & Grafana 설치 (선택사항)
```bash
# Helm으로 설치
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install prometheus prometheus-community/kube-prometheus-stack -n monitoring
```

### 3.2 로그 수집 (선택사항)
```bash
# ELK Stack 또는 Fluentd 설치
# 프로덕션 환경에서는 중앙화된 로깅 시스템 권장
```

## 🔧 4단계: 프로덕션 배포 고려사항

### 4.1 보안 설정
- Secret 관리 (HashiCorp Vault, AWS Secrets Manager 등)
- TLS/SSL 인증서 설정
- Network Policies 설정
- RBAC 설정

### 4.2 스케일링 설정
```bash
# HPA (Horizontal Pod Autoscaler) 설정
kubectl autoscale deployment msa-memo-app-auth-service -n msa-memo-app --cpu-percent=80 --min=2 --max=10
```

### 4.3 백업 및 복구
- 데이터베이스 백업 스케줄링
- Persistent Volume 백업
- Disaster Recovery 계획

## 🧪 5단계: 테스트

### 5.1 API 테스트
```bash
# Auth Service 테스트
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# 로그인 테스트
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=test@example.com&password=password123"
```

### 5.2 E2E 테스트
```bash
# Cypress 또는 Playwright를 사용한 E2E 테스트
cd frontend
npm run test:e2e
```

## 🚨 6단계: 트러블슈팅

### 6.1 일반적인 문제들

#### Pod가 시작되지 않는 경우
```bash
# Pod 상태 확인
kubectl describe pod <pod-name> -n msa-memo-app

# 로그 확인
kubectl logs <pod-name> -n msa-memo-app
```

#### 서비스 간 통신 문제
```bash
# 서비스 DNS 확인
kubectl run test-pod --image=busybox -it --rm -- nslookup auth-service
```

#### 데이터베이스 연결 문제
```bash
# PostgreSQL 연결 테스트
kubectl run test-db --image=postgres:15-alpine -it --rm -- psql -h auth-postgresql -U postgres -d auth_db
```

### 6.2 로그 분석
```bash
# 모든 Pod의 로그 확인
kubectl logs -l app.kubernetes.io/name=msa-memo-app -n msa-memo-app

# 특정 시간대 로그 확인
kubectl logs --since=1h deployment/msa-memo-app-auth-service -n msa-memo-app
```

## 📚 7단계: 추가 리소스

### 7.1 문서
- [Kubernetes 공식 문서](https://kubernetes.io/docs/)
- [Helm 공식 문서](https://helm.sh/docs/)
- [FastAPI 공식 문서](https://fastapi.tiangolo.com/)
- [React 공식 문서](https://reactjs.org/docs/)

### 7.2 도구
- [k9s](https://k9scli.io/) - 쿠버네티스 CLI 도구
- [Lens](https://k8slens.dev/) - 쿠버네티스 IDE
- [Portainer](https://www.portainer.io/) - Docker 관리 도구

## 🤝 8단계: 기여하기

프로젝트에 기여하고 싶으시다면:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📞 지원

문제가 있거나 질문이 있으시면:
- GitHub Issues 생성
- 이메일: your.email@example.com
- Slack: #msa-memo-app
