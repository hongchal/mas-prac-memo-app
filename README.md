# MSA Memo App

마이크로서비스 아키텍처(MSA) 기반 메모 애플리케이션

## 🏗️ 아키텍처

- **Frontend**: React + TypeScript
- **Backend**: FastAPI (Python)
- **Database**: PostgreSQL
- **Cache**: Redis
- **API Gateway**: Kong
- **Container Orchestration**: Kubernetes + Helm

## 🚀 빠른 시작

### 방법 1: Helm만 사용 (권장)

```bash
# 1. 개발 스크립트 실행
./scripts/dev.sh full

# 또는 단계별 실행
./scripts/dev.sh build    # Docker 이미지 빌드
./scripts/dev.sh deploy   # Kubernetes에 배포
./scripts/dev.sh test     # 포트 포워딩으로 테스트
```

### 방법 2: Docker Compose (로컬 개발용)

```bash
# 모든 서비스 시작
docker-compose up -d

# 프론트엔드 접속
open http://localhost:3000
```

## 📁 프로젝트 구조

```
msa_prac/
├── frontend/                 # React 프론트엔드
├── services/
│   ├── auth-service/        # 인증 서비스
│   ├── user-service/        # 사용자 관리 서비스
│   └── note-service/        # 메모 관리 서비스
├── helm/                    # Helm 차트
├── scripts/                 # 개발 스크립트
└── docker-compose.yml       # 로컬 개발용
```

## 🔧 개발 워크플로우

### Helm 개발 (권장)

```bash
# 코드 수정 후
./scripts/dev.sh build    # 이미지 재빌드
./scripts/dev.sh deploy   # Kubernetes 재배포
./scripts/dev.sh test     # 테스트
```

### Docker Compose 개발

```bash
# 코드 수정 후
docker-compose build      # 이미지 재빌드
docker-compose up -d      # 서비스 재시작
```

## 🌐 서비스 엔드포인트

### Helm 환경
- **Frontend**: http://localhost:3000
- **Auth Service**: http://localhost:8000
- **User Service**: http://localhost:8001
- **Note Service**: http://localhost:8002

### Docker Compose 환경
- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:8080

## 📊 서비스 간 통신

```
Frontend → API Gateway → Microservices
                ↓
        [Auth, User, Note Services]
                ↓
        [PostgreSQL Databases]
```

## 🎯 프로덕션 배포

```bash
# Helm 차트 배포
helm install msa-memo-app helm/msa-memo-app

# 또는 업그레이드
helm upgrade msa-memo-app helm/msa-memo-app
```

## 🛠️ 기술 스택

- **Frontend**: React, TypeScript, Tailwind CSS
- **Backend**: FastAPI, Python 3.11+
- **Database**: PostgreSQL
- **Cache**: Redis
- **Container**: Docker
- **Orchestration**: Kubernetes
- **Package Manager**: Helm
- **API Gateway**: Kong

## 📝 라이선스

MIT License
