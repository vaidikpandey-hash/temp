---
description: Restart Vite dev server (and optionally the Supabase Docker stack)
allowed-tools: Bash, PowerShell, Read
argument-hint: "[vite-port] | --full"
---

Restart the dev environment for Guardian Ledger.

## Default: Vite only

1. Pick the port to free: the numeric arg if given (e.g. `/restart-server 8080`), otherwise try 8080, 8081, 8082, 8083 in order.
2. Kill anything bound to that port:
   `Get-NetTCPConnection -LocalPort <port> -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }`
3. As a fallback, kill leftover Vite-only node processes (match on command line — never blanket-kill node.exe):
   `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*vite*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`
4. Re-launch with `run_in_background: true`:
   - Default: `npm run dev`
   - With port arg: `npm run dev -- --port <port>`
5. Wait for the `Local:` URL in the background output and report it back.

## With `--full` flag

If the user passed `--full` as the argument, also restart the Supabase stack before Vite:
1. `./.bin/supabase.exe stop`
2. `./.bin/supabase.exe start`
3. Then proceed with the Vite restart above (default port).

Do not touch other unrelated Docker containers (mariadb, admissionagent-*, etc.) — only the `supabase_*` containers belong to this project.
