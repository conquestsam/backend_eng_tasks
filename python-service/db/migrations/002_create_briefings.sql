-- Briefing recommendation enum
CREATE TYPE recommendation_enum AS ENUM ('buy', 'sell', 'hold', 'strong_buy', 'strong_sell');

-- Main briefings table
CREATE TABLE briefings (
    id              SERIAL PRIMARY KEY,
    company_name    VARCHAR(200) NOT NULL,
    ticker          VARCHAR(20)  NOT NULL,
    sector          VARCHAR(120),
    analyst_name    VARCHAR(160),
    summary         TEXT         NOT NULL,
    recommendation  recommendation_enum NOT NULL DEFAULT 'hold',
    is_generated    BOOLEAN      NOT NULL DEFAULT FALSE,
    generated_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_briefings_ticker ON briefings (ticker);

-- Key points
CREATE TABLE briefing_key_points (
    id            SERIAL PRIMARY KEY,
    briefing_id   INTEGER NOT NULL REFERENCES briefings(id) ON DELETE CASCADE,
    point_text    TEXT    NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_briefing_key_points_briefing_id ON briefing_key_points (briefing_id);

-- Risks
CREATE TABLE briefing_risks (
    id            SERIAL PRIMARY KEY,
    briefing_id   INTEGER NOT NULL REFERENCES briefings(id) ON DELETE CASCADE,
    risk_text     TEXT    NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_briefing_risks_briefing_id ON briefing_risks (briefing_id);

-- Metrics
CREATE TABLE briefing_metrics (
    id            SERIAL PRIMARY KEY,
    briefing_id   INTEGER NOT NULL REFERENCES briefings(id) ON DELETE CASCADE,
    metric_name   VARCHAR(120) NOT NULL,
    metric_value  VARCHAR(120) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (briefing_id, metric_name)
);

CREATE INDEX idx_briefing_metrics_briefing_id ON briefing_metrics (briefing_id);
