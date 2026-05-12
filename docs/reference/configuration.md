# Configuration reference

> Every config knob the app reads. Treat as a lookup, not a read-through.

Last reviewed: 2026-05

## Build / dev (`vite.config.ts`)

| Setting | Default | Why |
|---|---|---|
| `server.host` | `"::"` (any IPv6, also matches IPv4) | Lets WSL / VM hosts reach the dev server. Don't change unless you need to bind one interface only. |
| `server.port` | `8080` | Repo-wide convention. Matches `.claude/commands/start-server.md` and `restart-server.md`. |
| `plugins` | `[react(), componentTagger() (dev only)]` | `componentTagger` is the Lovable element inspector — only loaded in dev mode. |
| `resolve.alias['@']` | `path.resolve(__dirname, './src')` | Used everywhere as `@/components`, `@/hooks`, …. Mirror in `tsconfig.json` if you change it. |

Source: [vite.config.ts](../../vite.config.ts).

## TypeScript

Three configs:

| File | Purpose |
|---|---|
| `tsconfig.json` | Root; references the two below. |
| `tsconfig.app.json` | Browser code under `src/`. Strict mode. |
| `tsconfig.node.json` | `vite.config.ts` itself (Node target). |

`@/*` path alias is declared in `tsconfig.json` so editors resolve it.

## Tailwind / theming (`tailwind.config.ts`)

The theme uses HSL custom properties so dark/light + the gov-style theme can swap at runtime. Tokens defined:

| Token | Use |
|---|---|
| `primary`, `secondary`, `accent`, `muted`, `destructive` | Standard shadcn tokens. |
| `success`, `warning`, `info`, `gold` | Status indicators. Use these — never bare color literals — in any new chart or badge so theming stays consistent. |
| `sidebar.*` | A whole separate palette for the sidebar (slightly darker neutrals). |

Animations defined: `fade-in`, `slide-in-right`, `pulse-soft`, `shimmer`, plus the two shadcn `accordion` ones. Box-shadow tokens: `gov`, `gov-md`, `gov-lg` (subtle, rectangular — matches the gov-style aesthetic).

Fonts: `sans` → `"Source Sans 3"` → `"Inter"` → system; `heading` → `"Inter"` → system.

Source: [tailwind.config.ts](../../tailwind.config.ts).

## PostCSS / ESLint

- [postcss.config.js](../../postcss.config.js) — standard Tailwind + autoprefixer.
- [eslint.config.js](../../eslint.config.js) — `typescript-eslint`, `react-hooks`, `react-refresh`. Run with `npm run lint`.

## shadcn (`components.json`)

[components.json](../../components.json) tells `shadcn-ui` where to drop generated components. Don't hand-edit files under `src/components/ui/` — regenerate.

## Supabase (`supabase/config.toml`)

Project-level config. Today it only sets `verify_jwt = false` for each function. See [reference/environment.md](environment.md) for runtime-level Supabase config (ports, secrets).

## Claude Code commands

Two slash commands ship with this repo:

- [.claude/commands/start-server.md](../../.claude/commands/start-server.md) — bring Docker + Supabase + Vite up.
- [.claude/commands/restart-server.md](../../.claude/commands/restart-server.md) — restart Vite (with `--full`: also restart Supabase).
