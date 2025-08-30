from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from typing import Optional
import httpx

from ..core.config import settings
from ..core.database import get_db

security = HTTPBearer()


def verify_token(token: str) -> Optional[dict]:
    """토큰 검증"""
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        return payload
    except JWTError:
        return None


async def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> int:
    """현재 사용자 ID 가져오기"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    payload = verify_token(credentials.credentials)
    if payload is None:
        raise credentials_exception
    
    user_id: int = payload.get("user_id")
    if user_id is None:
        raise credentials_exception
    
    return user_id


async def verify_user_exists(user_id: int) -> bool:
    """사용자 존재 여부 확인 (User Service와 통신)"""
    try:
        async with httpx.AsyncClient() as client:
            # 먼저 사용자 ID로 시도
            response = await client.get(f"{settings.user_service_url}/users/{user_id}")
            if response.status_code == 200:
                return True
            
            # 사용자 ID로 찾을 수 없으면 모든 사용자를 가져와서 이메일로 매칭
            response = await client.get(f"{settings.user_service_url}/users/")
            if response.status_code == 200:
                users = response.json().get("users", [])
                # Auth Service에서 사용자 정보 가져오기
                auth_response = await client.get(f"{settings.auth_service_url}/auth/me")
                if auth_response.status_code == 200:
                    auth_user = auth_response.json()
                    user_email = auth_user.get("email")
                    if user_email:
                        for user in users:
                            if user.get("email") == user_email:
                                return True
            
            return False
    except Exception:
        return False
