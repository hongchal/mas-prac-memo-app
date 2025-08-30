from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .core.config import settings
from .core.database import init_db
from .routers import users

app = FastAPI(
    title=settings.app_name,
    description="User management service for MSA Memo App",
    version="1.0.0"
)

# CORS 미들웨어 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 라우터 등록
app.include_router(users.router)


@app.on_event("startup")
async def startup_event():
    """애플리케이션 시작 시 실행"""
    try:
        init_db()
    except Exception as e:
        print(f"Database initialization failed: {e}")
        # 데이터베이스 연결 실패해도 서비스는 계속 실행


@app.get("/")
async def root():
    """루트 엔드포인트"""
    return {
        "message": "User Service is running",
        "service": settings.app_name,
        "version": "1.0.0"
    }


@app.get("/health")
async def health_check():
    """헬스 체크 엔드포인트"""
    return {"status": "healthy", "service": settings.app_name}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
