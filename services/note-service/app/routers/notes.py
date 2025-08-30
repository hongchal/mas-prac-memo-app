from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..core.database import get_db
from ..models.note import Note, NoteShare
from ..schemas.note import NoteCreate, NoteUpdate, Note as NoteSchema, NoteList, NoteShareCreate, NoteShare as NoteShareSchema
from ..utils.auth import get_current_user_id, verify_user_exists

router = APIRouter(prefix="/notes", tags=["notes"])


@router.post("/", response_model=NoteSchema)
async def create_note(
    note_data: NoteCreate,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """새 메모 생성"""
    # 사용자 존재 확인 (일시적으로 비활성화)
    # if not await verify_user_exists(current_user_id):
    #     raise HTTPException(
    #         status_code=status.HTTP_404_NOT_FOUND,
    #         detail="User not found"
    #     )
    
    # 새 메모 생성
    db_note = Note(**note_data.dict(), user_id=current_user_id)
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    
    return db_note


@router.get("/", response_model=NoteList)
async def get_notes(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = None,
    is_archived: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """내 메모 목록 조회"""
    query = db.query(Note).filter(Note.user_id == current_user_id)
    
    if search:
        query = query.filter(
            Note.title.contains(search) | 
            Note.content.contains(search)
        )
    
    if is_archived is not None:
        query = query.filter(Note.is_archived == is_archived)
    
    total = query.count()
    notes = query.order_by(Note.updated_at.desc()).offset(skip).limit(limit).all()
    
    return NoteList(
        notes=notes,
        total=total,
        page=skip // limit + 1,
        size=limit
    )


@router.get("/public", response_model=NoteList)
async def get_public_notes(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """공개 메모 목록 조회"""
    query = db.query(Note).filter(Note.is_public == True, Note.is_archived == False)
    
    if search:
        query = query.filter(
            Note.title.contains(search) | 
            Note.content.contains(search)
        )
    
    total = query.count()
    notes = query.order_by(Note.created_at.desc()).offset(skip).limit(limit).all()
    
    return NoteList(
        notes=notes,
        total=total,
        page=skip // limit + 1,
        size=limit
    )


@router.get("/{note_id}", response_model=NoteSchema)
async def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """특정 메모 조회"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    
    # 권한 확인 (소유자이거나 공개 메모이거나 공유된 메모)
    if (note.user_id != current_user_id and 
        not note.is_public and 
        not db.query(NoteShare).filter(
            NoteShare.note_id == note_id,
            NoteShare.shared_with_user_id == current_user_id
        ).first()):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return note


@router.put("/{note_id}", response_model=NoteSchema)
async def update_note(
    note_id: int,
    note_update: NoteUpdate,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """메모 업데이트"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    
    # 소유자 확인
    if note.user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # 메모 업데이트
    update_data = note_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(note, field, value)
    
    db.commit()
    db.refresh(note)
    
    return note


@router.delete("/{note_id}")
async def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """메모 삭제"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    
    # 소유자 확인
    if note.user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # 공유 정보도 함께 삭제
    db.query(NoteShare).filter(NoteShare.note_id == note_id).delete()
    db.delete(note)
    db.commit()
    
    return {"message": "Note deleted successfully"}


@router.post("/{note_id}/share", response_model=NoteShareSchema)
async def share_note(
    note_id: int,
    share_data: NoteShareCreate,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """메모 공유"""
    # 메모 존재 및 소유자 확인
    note = db.query(Note).filter(Note.id == note_id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    
    if note.user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # 공유 대상 사용자 존재 확인
    if not await verify_user_exists(share_data.shared_with_user_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target user not found"
        )
    
    # 이미 공유된 메모인지 확인
    existing_share = db.query(NoteShare).filter(
        NoteShare.note_id == note_id,
        NoteShare.shared_with_user_id == share_data.shared_with_user_id
    ).first()
    
    if existing_share:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Note already shared with this user"
        )
    
    # 메모 공유
    db_share = NoteShare(**share_data.dict())
    db.add(db_share)
    db.commit()
    db.refresh(db_share)
    
    return db_share


@router.get("/shared/with-me", response_model=NoteList)
async def get_shared_notes(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """나와 공유된 메모 목록 조회"""
    # 공유된 메모 ID 목록 가져오기
    shared_note_ids = db.query(NoteShare.note_id).filter(
        NoteShare.shared_with_user_id == current_user_id
    ).subquery()
    
    # 공유된 메모 조회
    query = db.query(Note).filter(Note.id.in_(shared_note_ids))
    total = query.count()
    notes = query.order_by(Note.updated_at.desc()).offset(skip).limit(limit).all()
    
    return NoteList(
        notes=notes,
        total=total,
        page=skip // limit + 1,
        size=limit
    )
