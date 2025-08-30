from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class NoteBase(BaseModel):
    title: str
    content: Optional[str] = None
    is_public: bool = False
    is_archived: bool = False


class NoteCreate(NoteBase):
    pass


class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    is_public: Optional[bool] = None
    is_archived: Optional[bool] = None


class NoteInDB(NoteBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class Note(NoteInDB):
    pass


class NoteList(BaseModel):
    notes: List[Note]
    total: int
    page: int
    size: int


class NoteShareCreate(BaseModel):
    note_id: int
    shared_with_user_id: int
    permission: str = "read"


class NoteShare(NoteShareCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
