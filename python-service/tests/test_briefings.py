from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models import Briefing, BriefingKeyPoint, BriefingMetric, BriefingRisk  # noqa: F401


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    testing_session_local = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)

    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


SAMPLE_BRIEFING = {
    "company_name": "Acme Corp",
    "ticker": "ACME",
    "sector": "Technology",
    "analyst_name": "Jane Doe",
    "summary": "Strong cloud growth trajectory.",
    "recommendation": "buy",
    "key_points": [
        {"point_text": "Revenue up 30% YoY"},
        {"point_text": "APAC expansion underway"},
    ],
    "risks": [
        {"risk_text": "EU regulatory headwinds"},
    ],
    "metrics": [
        {"metric_name": "P/E Ratio", "metric_value": "25.3"},
        {"metric_name": "Market Cap", "metric_value": "$4.2B"},
    ],
}


def test_create_briefing(client: TestClient) -> None:
    response = client.post("/briefings", json=SAMPLE_BRIEFING)
    assert response.status_code == 201
    data = response.json()
    assert data["company_name"] == "Acme Corp"
    assert data["ticker"] == "ACME"
    assert data["recommendation"] == "buy"
    assert len(data["key_points"]) == 2
    assert len(data["risks"]) == 1
    assert len(data["metrics"]) == 2
    assert data["is_generated"] is False


def test_list_briefings(client: TestClient) -> None:
    client.post("/briefings", json=SAMPLE_BRIEFING)
    client.post("/briefings", json={**SAMPLE_BRIEFING, "ticker": "OTHER", "company_name": "Other Corp"})

    response = client.get("/briefings")
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 2


def test_list_briefings_pagination(client: TestClient) -> None:
    client.post("/briefings", json=SAMPLE_BRIEFING)
    client.post("/briefings", json={**SAMPLE_BRIEFING, "ticker": "OTHER", "company_name": "Other Corp"})

    response = client.get("/briefings?skip=0&limit=1")
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 1


def test_get_briefing(client: TestClient) -> None:
    create = client.post("/briefings", json=SAMPLE_BRIEFING)
    briefing_id = create.json()["id"]

    response = client.get(f"/briefings/{briefing_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == briefing_id
    assert data["company_name"] == "Acme Corp"


def test_get_briefing_not_found(client: TestClient) -> None:
    response = client.get("/briefings/99999")
    assert response.status_code == 404


def test_update_briefing(client: TestClient) -> None:
    create = client.post("/briefings", json=SAMPLE_BRIEFING)
    briefing_id = create.json()["id"]

    response = client.patch(
        f"/briefings/{briefing_id}",
        json={"summary": "Updated summary", "recommendation": "strong_buy"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["summary"] == "Updated summary"
    assert data["recommendation"] == "strong_buy"


def test_update_briefing_key_points(client: TestClient) -> None:
    create = client.post("/briefings", json=SAMPLE_BRIEFING)
    briefing_id = create.json()["id"]

    response = client.patch(
        f"/briefings/{briefing_id}",
        json={"key_points": [{"point_text": "New key point"}]},
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data["key_points"]) == 1
    assert data["key_points"][0]["point_text"] == "New key point"


def test_delete_briefing(client: TestClient) -> None:
    create = client.post("/briefings", json=SAMPLE_BRIEFING)
    briefing_id = create.json()["id"]

    response = client.delete(f"/briefings/{briefing_id}")
    assert response.status_code == 204

    get_response = client.get(f"/briefings/{briefing_id}")
    assert get_response.status_code == 404


def test_generate_briefing(client: TestClient) -> None:
    create = client.post("/briefings", json=SAMPLE_BRIEFING)
    briefing_id = create.json()["id"]

    response = client.post(f"/briefings/{briefing_id}/generate")
    assert response.status_code == 200
    data = response.json()
    assert data["is_generated"] is True
    assert data["generated_at"] is not None


def test_get_html_report(client: TestClient) -> None:
    create = client.post("/briefings", json=SAMPLE_BRIEFING)
    briefing_id = create.json()["id"]

    response = client.get(f"/briefings/{briefing_id}/html")
    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert "Acme Corp" in response.text
    assert "ACME" in response.text
