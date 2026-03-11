from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class RecommendationEnum(str, Enum):
    buy = "buy"
    sell = "sell"
    hold = "hold"
    strong_buy = "strong_buy"
    strong_sell = "strong_sell"


# --- Nested create schemas ---


class KeyPointCreate(BaseModel):
    point_text: str = Field(min_length=1, max_length=2000)


class RiskCreate(BaseModel):
    risk_text: str = Field(min_length=1, max_length=2000)


class MetricCreate(BaseModel):
    metric_name: str = Field(min_length=1, max_length=120)
    metric_value: str = Field(min_length=1, max_length=120)


# --- Nested read schemas ---


class KeyPointRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    point_text: str
    display_order: int


class RiskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    risk_text: str
    display_order: int


class MetricRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    metric_name: str
    metric_value: str


# --- Briefing schemas ---


class BriefingCreate(BaseModel):
    company_name: str = Field(min_length=1, max_length=200)
    ticker: str = Field(min_length=1, max_length=20)
    sector: str | None = Field(default=None, max_length=120)
    analyst_name: str | None = Field(default=None, max_length=160)
    summary: str = Field(min_length=1)
    recommendation: RecommendationEnum = RecommendationEnum.hold
    key_points: list[KeyPointCreate] = Field(default_factory=list)
    risks: list[RiskCreate] = Field(default_factory=list)
    metrics: list[MetricCreate] = Field(default_factory=list)


class BriefingUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=200)
    ticker: str | None = Field(default=None, min_length=1, max_length=20)
    sector: str | None = Field(default=None, max_length=120)
    analyst_name: str | None = Field(default=None, max_length=160)
    summary: str | None = Field(default=None, min_length=1)
    recommendation: RecommendationEnum | None = None
    key_points: list[KeyPointCreate] | None = None
    risks: list[RiskCreate] | None = None
    metrics: list[MetricCreate] | None = None


class BriefingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_name: str
    ticker: str
    sector: str | None
    analyst_name: str | None
    summary: str
    recommendation: str
    is_generated: bool
    generated_at: datetime | None
    created_at: datetime
    updated_at: datetime
    key_points: list[KeyPointRead]
    risks: list[RiskRead]
    metrics: list[MetricRead]
