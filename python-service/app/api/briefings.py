from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.briefing import BriefingCreate, BriefingRead, BriefingUpdate
from app.services.briefing_service import (
    create_briefing,
    delete_briefing,
    get_briefing,
    list_briefings,
    mark_as_generated,
    update_briefing,
)
from app.services.report_formatter import render_briefing_html

router = APIRouter(prefix="/briefings", tags=["briefings"])


@router.post("", response_model=BriefingRead, status_code=status.HTTP_201_CREATED)
def create(payload: BriefingCreate, db: Annotated[Session, Depends(get_db)]) -> BriefingRead:
    briefing = create_briefing(db, payload)
    return BriefingRead.model_validate(briefing)


@router.get("", response_model=list[BriefingRead])
def list_all(
    db: Annotated[Session, Depends(get_db)],
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
) -> list[BriefingRead]:
    briefings = list_briefings(db, skip=skip, limit=limit)
    return [BriefingRead.model_validate(b) for b in briefings]


@router.get("/{briefing_id}", response_model=BriefingRead)
def get_one(briefing_id: int, db: Annotated[Session, Depends(get_db)]) -> BriefingRead:
    briefing = get_briefing(db, briefing_id)
    return BriefingRead.model_validate(briefing)


@router.patch("/{briefing_id}", response_model=BriefingRead)
def update(
    briefing_id: int,
    payload: BriefingUpdate,
    db: Annotated[Session, Depends(get_db)],
) -> BriefingRead:
    briefing = update_briefing(db, briefing_id, payload)
    return BriefingRead.model_validate(briefing)


@router.delete("/{briefing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(briefing_id: int, db: Annotated[Session, Depends(get_db)]) -> None:
    delete_briefing(db, briefing_id)


@router.post("/{briefing_id}/generate", response_model=BriefingRead)
def generate(briefing_id: int, db: Annotated[Session, Depends(get_db)]) -> BriefingRead:
    briefing = mark_as_generated(db, briefing_id)
    return BriefingRead.model_validate(briefing)


@router.get("/{briefing_id}/html", response_class=HTMLResponse)
def get_html(briefing_id: int, db: Annotated[Session, Depends(get_db)]) -> HTMLResponse:
    briefing = get_briefing(db, briefing_id)
    html = render_briefing_html(briefing)
    return HTMLResponse(content=html)
