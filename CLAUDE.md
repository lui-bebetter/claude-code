# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repository is

This repo archives the **leaked source of Anthropic's Claude Code CLI** (leaked 2026-03-31). It is *not* an active product repo — it is an exploration/study archive. There are effectively **two separate codebases with different rules and toolchains**:

| Area | What it is | Toolchain | Editable? |
|------|-----------|-----------|-----------|
| `src/` | The original leaked Claude Code source, preserved as-is (~1,900 files, 512K+ LOC) | Bun + esbuild | **No — treat as read-only.** Per `CONTRIBUTING.md`, `src/` must not be modified; the unmodified original lives in the `backup` branch. |
| `mcp-server/` | A standalone MCP server (published to npm as `warrioraashuu-codemaster`) that lets MCP clients browse `src/` | Node + tsc + tsx | Yes |
| `docs/`, `scripts/`, `mcp-server/` | Documentation, build/smoke-test tooling, exploration aids | — | Yes |

When asked to "fix a bug" or "add a feature," first determine which side of this line the request falls on. Changes to `src/` are appropriate only for local experimentation (e.g. getting it to build/run), never as contributions.

## Commands

All root commands operate on `src/`. Run from the repo root with **Bun** (`engines.bun >= 1.1.0`):

```bash
bun install              # install deps (use this, not npm — bun.lock is authoritative)
bun run check            # lint + typecheck (biome check src/ && tsc --noEmit) — the main gate
bun run typecheck        # tsc --noEmit only
bun run lint             # biome check src/
bun run lint:fix         # biome check --write src/  (autofix)
bun run format           # biome format --write src/
bun run build            # dev bundle → dist/cli.mjs (esbuild)
bun run build:prod       # minified production bundle
bun run build:watch      # rebuild on change
bun run dev              # run the CLI directly via Bun TS runtime (scripts/dev.ts)
bun scripts/dev.ts -- --help   # pass CLI args through to the running CLI
```

There is **no unit-test framework**. "Tests" are standalone smoke scripts that import the real modules and assert they initialize without crashing. Run one at a time:

```bash
bun scripts/test-services.ts   # services init (GrowthBook, MCP, OAuth, ...)
bun scripts/test-auth.ts
bun scripts/test-commands.ts
bun scripts/test-mcp.ts
```

`scripts/build.sh [install|check|all]` and `scripts/ci-build.sh` wrap install → typecheck → lint → (prod build + run-verify).

For the **mcp-server** (separate Node project — uses npm, not bun):

```bash
cd mcp-server
npm install
npm run dev      # run with tsx, no build step
npm run build    # compile to dist/ (tsc)
npm start        # node dist/index.js (stdio); npm run start:http for HTTP transport
```

## Build system — why it differs from a normal repo

The original source was built with **Bun's internal bundler**. The leaked tree was made buildable outside Anthropic by adding an esbuild-based build (`scripts/build-bundle.ts`) plus runtime shims. Three mechanisms are pervasive and will confuse you if you don't know them:

1. **`import { feature } from 'bun:bundle'`** — compile-time feature flags for dead-code elimination. `bun:bundle` is aliased to `src/shims/bun-bundle.ts`, where flags read from `CLAUDE_CODE_*` env vars (all default **off**). Enable one for a dev run, e.g. `CLAUDE_CODE_BRIDGE_MODE=1 bun run dev`. Flags include `PROACTIVE`, `KAIROS`, `BRIDGE_MODE`, `DAEMON`, `VOICE_MODE`, `AGENT_TRIGGERS`, `COORDINATOR_MODE`, `WORKFLOW_SCRIPTS`, `MONITOR_TOOL` (full list in the shim).

2. **`process.env.USER_TYPE === 'ant'`** — gates Anthropic-employee-only code. The production build defines this to `"external"` so those branches are stripped. Such code is typically pulled in via conditional `require(...)` (see top of `src/tools.ts`) rather than static `import`, so it can be eliminated. Lines marked `ANT-ONLY` / `biome-ignore ... organizeImports` must keep their order.

3. **`MACRO.*` globals** (e.g. `MACRO.VERSION`) — inlined at build time via esbuild `define`; in dev they come from `src/shims/macro.ts`.

Import conventions in `src/`: ESM with **`.js` extensions even on `.ts`/`.tsx` files**, and bare **`src/...`** imports relying on tsconfig `baseUrl: "."` (esbuild resolves these via a custom `srcResolverPlugin`). The real runtime entrypoint is **`src/entrypoints/cli.tsx`** (per `package.json` `bin` and the bundler), even though docs/README narrate startup from `src/main.tsx`.

## Code style (`src/` follows Biome — `biome.json`)

Tabs (width 2), single quotes, semicolons as-needed, line width 100. `noExplicitAny` and `noNonNullAssertion` are off; unused imports/vars are warnings. Imports are auto-organized except where explicitly ignored. New tooling code (mcp-server/scripts) is also TypeScript strict + ESM.

## Architecture of the leaked CLI (`src/`)

Pipeline: `User Input → CLI parser (Commander.js) → QueryEngine → Anthropic API → tool-call loop → React/Ink terminal UI`. The entire UI is **React rendered to the terminal via Ink** — components, hooks, context, and a custom store, just like a React web app.

Core pieces (the big files hold most of the logic):

- **`src/QueryEngine.ts`** (~46K lines) — the heart: streaming responses, the tool-call loop, extended-thinking budget, retries/backoff, token+cost counting, context-window management.
- **`src/Tool.ts`** (~29K) + **`src/tools/`** — every capability Claude invokes is a self-contained tool built with `buildTool({ name, inputSchema (Zod), call, checkPermissions, ... })`. Each tool lives in its own dir: `{Tool}.ts(x)` (logic), `UI.tsx` (terminal rendering), `prompt.ts` (system-prompt contribution). Registered in `src/tools.ts`.
- **`src/commands.ts`** (~25K) + **`src/commands/`** — slash commands (`/commit`, `/review`, `/mcp`, ...), in three kinds: PromptCommand (sends a templated prompt to the LLM), LocalCommand (in-process, returns text), LocalJSXCommand (in-process, returns JSX).
- **State**: `src/state/` — a global `AppState` store passed into tool contexts; React context providers in `src/context/`.
- **Permissions**: `src/hooks/toolPermission/` — checked on every tool invocation, resolved by permission mode (`default`, `plan`, `bypassPermissions`, `auto`).
- **Subsystems**: `src/bridge/` (IDE integration, start at `bridgeMain.ts`), `src/services/mcp/` + `src/tools/MCPTool/` (MCP client/server), `src/coordinator/` (multi-agent), `src/skills/`, `src/plugins/` (+ `src/services/plugins/`), `src/memdir/` (persistent memory), `src/services/oauth/` (auth), `src/schemas/` (Zod config) + `src/migrations/` (config upgrades).

Heavy deps (OpenTelemetry ~400KB, gRPC ~700KB) are loaded via lazy dynamic `import()` only when needed.

## Documentation map

The `docs/` directory is the authoritative deep-dive for this archive — prefer reading it over re-deriving structure:

- `docs/architecture.md` — pipeline, startup, state, build system, feature flags
- `docs/tools.md` — full catalog of the ~40 agent tools
- `docs/commands.md` — all slash commands
- `docs/subsystems.md` — Bridge, MCP, permissions, plugins, skills, tasks, memory, voice
- `docs/exploration-guide.md` — navigation, study paths, and useful ripgrep patterns (e.g. `rg "buildTool\(" src/tools/`)
