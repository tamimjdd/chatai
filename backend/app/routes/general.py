from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from pydantic import BaseModel

from app.core.database import get_db
from app.models.schemas import VoicePreset
from app.services.personaplex import personaplex_service

router = APIRouter()


class VoiceResponse(BaseModel):
    id: str
    name: str
    category: str
    gender: str

    class Config:
        from_attributes = True


@router.get("/voices", response_model=List[VoiceResponse])
async def list_voices():
    voices = personaplex_service.get_available_voices()
    return [VoiceResponse(**v) for v in voices]


@router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "PersonaPlex Live Talking AI",
        "version": "1.0.0",
    }
