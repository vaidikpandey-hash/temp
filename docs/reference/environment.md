# Environment & secrets

> What you need set, where, to run the app. Local dev is fully bundled in the repo (Docker + supabase CLI in `.bin/`); only the AI key is missing by default.

Last reviewed: 2026-05

## Frontend (Vite)

Read at build time via `import.meta.env.*`. Both have local-dev defaults so a fresh checkout works without an `.env` file.

| Variable | Default | Where read | Notes |
|---|---|---|---|
| `VITE_SUPABASE_URL` | `http://127.0.0.1:54321` | [src/integrations/supabase/client.ts:7](../../src/integrations/supabase/client.ts#L7) | Override to point at a remote Supabase project. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH` (well-known local-dev key) | [src/integrations/supabase/client.ts:9](../../src/integrations/supabase/client.ts#L9) | Anon key. Safe to commit only because it's the well-known local default — replace before any non-local deploy. |

To override locally, create a `.env.local` at the repo root:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<anon key from project settings>
```

`.env.local` is ignored by the `.gitignore`'s `*.local` rule.

## Edge functions (Deno)

Read at function runtime via `Deno.env.get`.

| Variable | Default | Where read | What happens if missing |
|---|---|---|---|
| `LOVABLE_API_KEY` | none — **required** | [process-document/index.ts:67](../../supabase/functions/process-document/index.ts#L67), [ai-reviewer-assist/index.ts:38](../../supabase/functions/ai-reviewer-assist/index.ts#L38) | The function returns `500` with `LOVABLE_API_KEY is not configured`. UI shows a manual-review fallback. |
| `SUPABASE_URL` | auto-injected by the Supabase platform | [process-document/index.ts:68](../../supabase/functions/process-document/index.ts#L68) | DB update fails. |
| `SUPABASE_SERVICE_ROLE_KEY` | auto-injected by the Supabase platform | [process-document/index.ts:69](../../supabase/functions/process-document/index.ts#L69) | DB update fails. |

Set the AI key locally:

```sh
supabase secrets set LOVABLE_API_KEY=lov_xxxxxxxxxxxxxxxx
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are populated automatically by the platform for both local and hosted runtimes — don't set them by hand.

## Local Supabase stack ports

Brought up by `./.bin/supabase.exe start`. Default ports (override in `supabase/config.toml` if they clash):

| Service | URL |
|---|---|
| API gateway (PostgREST + Auth + Storage + Edge functions) | http://127.0.0.1:54321 |
| Postgres | `postgresql://postgres:postgres@127.0.0.1:54322/postgres` |
| Studio | http://127.0.0.1:54323 |
| Inbucket (catches local auth emails) | http://127.0.0.1:54324 |

## Docker

The Supabase stack runs as containers named `supabase_*`. **Do not** touch other containers when restarting — the `restart-server` command is explicit about this. If port 54321/2/3 is taken, find the holder with `docker ps` rather than `Stop-Process`.

## Function-level config

[supabase/config.toml](../../supabase/config.toml):

```toml
project_id = "hrhqighzfigqirfbgubq"

[functions.process-document]      verify_jwt = false
[functions.ai-reviewer-assist]    verify_jwt = false
[functions.seed-test-documents]   verify_jwt = false
[functions.seed-transactions]     verify_jwt = false
[functions.seed-providers]        verify_jwt = false
```

Every function has `verify_jwt = false` for the demo. Reverse all of these before going beyond local dev — see [ADR-0004](../decisions/0004-permissive-rls-demo.md).

## Tooling versions

| Tool | Version known to work |
|---|---|
| Node | 18+ |
| npm | matches Node |
| Bun | also works — `bun.lockb` and `bun.lock` are checked in. Either `bun install` or `npm install` is fine. |
| Docker Desktop | latest stable |
| Supabase CLI | bundled at `.bin/supabase.exe` |

The bundled Supabase CLI binary is Windows-only. On macOS/Linux, install via Homebrew (`brew install supabase/tap/supabase`) and substitute `supabase` for `./.bin/supabase.exe` in the slash commands.
