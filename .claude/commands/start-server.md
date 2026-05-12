---
description: Start the local Supabase Docker stack + Vite dev server
allowed-tools: Bash, PowerShell, Read
argument-hint: "[vite-port]"
---

Bring up the full local dev environment for Guardian Ledger.

## Steps

1. **Docker daemon.** Confirm Docker is reachable: `docker info --format '{{.ServerVersion}}'`. If it errors, start Docker Desktop (`Start-Process 'C:\Program Files\Docker\Docker\Docker Desktop.exe'`) and wait until `docker info` succeeds.

2. **Supabase stack.** Check if the Supabase containers are already running: `docker ps --filter "name=supabase_" --format '{{.Names}}'`. If none are listed, start the stack from the project root:
   `./.bin/supabase.exe start`
   This brings up Postgres on 54322, the API gateway on 54321, and Studio on 54323. First boot pulls ~1GB of images and can take several minutes; subsequent boots are fast.

3. **Node modules.** If `node_modules/` is missing, run `npm install`.

4. **Vite.** Launch the dev server with `run_in_background: true`:
   - Default: `npm run dev`
   - With port arg: `npm run dev -- --port $ARGUMENTS`
   Wait for the `Local:` URL in the background output before reporting back.

5. **Report.** Print:
   - Vite URL (from step 4)
   - Supabase API: http://127.0.0.1:54321
   - Supabase Studio: http://127.0.0.1:54323
   - Postgres: `postgresql://postgres:postgres@127.0.0.1:54322/postgres`

Do not kill any existing background processes from this command — only `/restart-server` does that.
