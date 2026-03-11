# Design Notes & Decisions

## Architecture Decisions

### Python Service — Manual SQL Migrations (not Alembic)
The starter repo provides a custom SQL migration runner (`app.db.run_migrations`). I kept this pattern rather than introducing Alembic to respect the instruction *"Do not replace the project structure with a different architecture."* Migrations live in `db/migrations/` as plain `.sql` files with matching `.down.sql` rollbacks.

### Python Service — Sync SQLAlchemy
The starter uses synchronous `Session` with `create_engine`. I maintained this for consistency. For production scale, switching to `async_session` with `create_async_engine` would allow concurrent request handling, but it would require rewriting all service functions and the DB dependency.

### TypeScript Service — In-Memory Queue
The starter's `QueueService` is a simple in-memory array. I extended it with job status tracking rather than introducing Redis/BullMQ. The `SummariesService` processes jobs asynchronously (fire-and-forget Promise) to simulate background processing. For production, this would be replaced with BullMQ + Redis workers.

### TypeScript Service — Conditional Gemini Provider
The `LlmModule` uses a factory to bind either `GeminiSummarizationProvider` (when `GEMINI_API_KEY` is set) or `FakeSummarizationProvider`. This allows local dev/testing without an API key while enabling real LLM integration in deployment.

## Schema Decisions

### Briefings (Python)
- **Normalization**: Key points, risks, and metrics are separate tables rather than JSONB arrays. This enables ordering (`display_order`), individual updates, and proper relational constraints.
- **Cascade**: `ON DELETE CASCADE` on all child FKs — deleting a briefing removes all related data.
- **Unique metric names**: `UNIQUE(briefing_id, metric_name)` prevents duplicate metrics within a briefing.
- **Indexes**: `ticker` indexed for lookup queries; all FK columns indexed for join performance.

### Candidates (TypeScript)
- **UUID primary keys**: Using `uuid_generate_v4()` for globally unique, non-sequential IDs.
- **JSONB for arrays**: `strengths` and `concerns` stored as JSONB since they're simple string arrays without relational needs.
- **Enum types**: PostgreSQL enums for `document_type`, `summary_status`, and `recommended_decision` — type-safe at the database level.
- **Score check constraint**: `CHECK(score >= 0 AND score <= 100)` enforces valid range.

## Trade-offs

| Decision | Trade-off |
|---|---|
| Sync SQLAlchemy | Simpler code, but limits concurrency under load |
| In-memory queue | No external dependency, but jobs lost on restart |
| `selectin` lazy loading | Avoids N+1 at cost of extra SELECT per relationship |
| Inline CSS in template | Self-contained HTML, but larger file size |
| Fake auth | Fast development, but no real security |

## Assumptions

1. **Single database**: Both services share `assessment_db`. In production, each would have its own DB.
2. **Workspace context**: The `x-workspace-id` header is trusted. In production, workspace ownership would be validated against a user-workspace mapping table.
3. **File storage**: Documents store `rawText` directly in the DB. In production, raw files would go to object storage (S3/GCS) with only metadata in the DB.
4. **No rate limiting**: API rate limiting is not implemented. In production, use middleware or API gateway.
5. **No authentication**: Using fake auth guard. In production, integrate JWT/OAuth2.

## Future Improvements

- **Caching**: Add Redis cache for rendered HTML reports (Python) and summary results (TypeScript)
- **Real queue**: Replace in-memory queue with BullMQ + Redis for durable job processing
- **Async Python**: Migrate to async SQLAlchemy for better concurrency
- **Monitoring**: Add health check endpoints that verify DB/Redis connectivity
- **CI/CD**: GitHub Actions for test + lint + type-check on push
- **Docker**: Add Dockerfiles for each service and a full `docker-compose.yml` for local dev
- **API versioning**: Add `/api/v1/` prefix for future backward compatibility
