import os
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # 기본 설정
    app_name: str = "Note Service"
    debug: bool = False
    
    # 데이터베이스 설정
    database_url: str = f"postgresql://{os.getenv('DB_USER', 'postgres')}:{os.getenv('DB_PASSWORD', 'password')}@{os.getenv('DB_HOST', 'localhost')}:{os.getenv('DB_PORT', '5432')}/{os.getenv('DB_NAME', 'note_db')}"
    
    # JWT 설정 (Auth Service와 동일한 키 사용)
    secret_key: str = "your-secret-key-here"
    algorithm: str = "HS256"
    
    # 서비스 설정
    auth_service_url: str = "http://auth-service:8000"
    user_service_url: str = "http://user-service:8001"
    
    # CORS 설정
    allowed_origins: str = "http://localhost:3000,http://frontend:3000"
    
    @property
    def allowed_origins_list(self) -> list:
        """CORS origins를 리스트로 변환"""
        return [origin.strip() for origin in self.allowed_origins.split(",")]
    
    class Config:
        env_file = ".env"


settings = Settings()
