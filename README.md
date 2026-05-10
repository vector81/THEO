# engine·00

Demo-ready MVP scaffold for a deterministic client-facing generation pipeline.

Hot path:

1. ingest raw input
2. extract `{ worker, client, date, hours, source }`
3. enrich with weighted tags and per-client cooldown
4. render a template without an LLM
5. deliver to enabled channels

LLMs are reserved for seed generation and optional post-generation polish behind a future flag.

Run locally:

```powershell
pnpm install
pnpm demo
pnpm check
```

Supabase path:

1. Apply `supabase/migrations/0001_initial_engine_schema.sql` to the project.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` in `.env`.
3. Run `pnpm seed`.
4. Use `POST /api/ingest/json`, then `POST /api/generate/run` with the returned `record_id`.

The static console remains at `engine_console.html` for MVP. `apps/console` is the future Next.js port target.
