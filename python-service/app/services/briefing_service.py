from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BriefingNotFoundError
from app.models.briefing import Briefing, BriefingKeyPoint, BriefingMetric, BriefingRisk
from app.schemas.briefing import BriefingCreate, BriefingUpdate


def _load_options():
    """Common eager-loading options to avoid N+1 queries."""
    return [
        selectinload(Briefing.key_points),
        selectinload(Briefing.risks),
        selectinload(Briefing.metrics),
    ]


def create_briefing(db: Session, payload: BriefingCreate) -> Briefing:
    briefing = Briefing(
        company_name=payload.company_name.strip(),
        ticker=payload.ticker.strip().upper(),
        sector=payload.sector,
        analyst_name=payload.analyst_name,
        summary=payload.summary.strip(),
        recommendation=payload.recommendation.value,
    )

    for idx, kp in enumerate(payload.key_points):
        briefing.key_points.append(
            BriefingKeyPoint(point_text=kp.point_text.strip(), display_order=idx)
        )

    for idx, risk in enumerate(payload.risks):
        briefing.risks.append(
            BriefingRisk(risk_text=risk.risk_text.strip(), display_order=idx)
        )

    for metric in payload.metrics:
        briefing.metrics.append(
            BriefingMetric(
                metric_name=metric.metric_name.strip(),
                metric_value=metric.metric_value.strip(),
            )
        )

    db.add(briefing)
    db.commit()
    db.refresh(briefing)
    return briefing


def get_briefing(db: Session, briefing_id: int) -> Briefing:
    query = (
        select(Briefing)
        .options(*_load_options())
        .where(Briefing.id == briefing_id)
    )
    briefing = db.scalars(query).first()
    if briefing is None:
        raise BriefingNotFoundError(briefing_id)
    return briefing


def list_briefings(db: Session, skip: int = 0, limit: int = 20) -> list[Briefing]:
    query = (
        select(Briefing)
        .options(*_load_options())
        .order_by(Briefing.created_at.desc(), Briefing.id.desc())
        .offset(skip)
        .limit(limit)
    )
    return list(db.scalars(query).all())


def update_briefing(db: Session, briefing_id: int, payload: BriefingUpdate) -> Briefing:
    briefing = get_briefing(db, briefing_id)

    update_data = payload.model_dump(exclude_unset=True)

    # Scalar fields
    scalar_fields = {"company_name", "ticker", "sector", "analyst_name", "summary", "recommendation"}
    for field in scalar_fields:
        if field in update_data:
            value = update_data[field]
            if field == "recommendation" and value is not None:
                value = value.value if hasattr(value, "value") else value
            elif field == "ticker" and value is not None:
                value = value.strip().upper()
            elif isinstance(value, str):
                value = value.strip()
            setattr(briefing, field, value)

    # Replace key_points if provided
    if "key_points" in update_data and update_data["key_points"] is not None:
        briefing.key_points.clear()
        for idx, kp in enumerate(payload.key_points):  # type: ignore[union-attr]
            briefing.key_points.append(
                BriefingKeyPoint(point_text=kp.point_text.strip(), display_order=idx)
            )

    # Replace risks if provided
    if "risks" in update_data and update_data["risks"] is not None:
        briefing.risks.clear()
        for idx, risk in enumerate(payload.risks):  # type: ignore[union-attr]
            briefing.risks.append(
                BriefingRisk(risk_text=risk.risk_text.strip(), display_order=idx)
            )

    # Replace metrics if provided
    if "metrics" in update_data and update_data["metrics"] is not None:
        briefing.metrics.clear()
        for metric in payload.metrics:  # type: ignore[union-attr]
            briefing.metrics.append(
                BriefingMetric(
                    metric_name=metric.metric_name.strip(),
                    metric_value=metric.metric_value.strip(),
                )
            )

    briefing.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(briefing)
    return briefing


def delete_briefing(db: Session, briefing_id: int) -> None:
    briefing = get_briefing(db, briefing_id)
    db.delete(briefing)
    db.commit()


def mark_as_generated(db: Session, briefing_id: int) -> Briefing:
    briefing = get_briefing(db, briefing_id)
    briefing.is_generated = True
    briefing.generated_at = datetime.now(timezone.utc)
    briefing.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(briefing)
    return briefing
