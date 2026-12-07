# Sharedots (`SHAREDOTS`) — Repository Context & Architecture Guide

> **Purpose:** Starting context for engineers and AI coding agents working in `Sharedots/SHAREDOTS`.
> **GitHub:** `https://github.com/Sharedots/SHAREDOTS.git`
> **Sibling Org Repositories (kept strictly separate):**
> - **Remote-Dots** (`https://github.com/Sharedots/Remote-Dots.git`) — Rust + Flutter remote desktop app (AGPL-3.0, based on RustDesk).
> - **Remote-Dots-AI** (`https://github.com/Sharedots/Remote-Dots-AI.git`) — AI-powered phone-to-desktop remote control (Python FastAPI + Gemini ADK + WebRTC + Tauri + Expo).

---

## 1. What Sharedots Is

**Sharedots** is a universal distributed compute mesh that lets laptops, desktops, edge nodes, and cloud instances form compute **rooms** and execute partitioned workloads (Python, WASM, containers, GPU/ML) in parallel.

End-to-end data flow:
1. A user creates or joins a **Room** (`sharedots up`, `sharedots room create`, SDK, or Web Dashboard).
2. **Worker nodes** (`crates/sharedots-daemon` binary `sharedots-daemon.exe` or Node fallback `node-worker.ts`) register with `apps/coordinator`, send periodic heartbeats + host telemetry, and pull leased tasks.
3. Clients submit jobs via **CLI** (`@sharedots/cli`), **TS SDK** (`sharedots`), **Python SDK** (`packages/sdk-python`), **TUI** (`@sharedots/tui`), or **Web Frontend** (`apps/web-frontend`).
4. **Coordinator** (`apps/coordinator`) partitions jobs, schedules/work-steals tasks across workers, tracks leases, stores artifacts, and aggregates results.

---

## 2. Workspace Layout

This is a **pnpm** monorepo (`pnpm-workspace.yaml`) paired with a **Cargo** workspace (`Cargo.toml`) and a **Python** package (`packages/sdk-python`).

```text
SHAREDOTS/
├── apps/
│   ├── coordinator/       # @sharedots/coordinator — central HTTP/WS job & worker coordinator
│   ├── web-backend/       # @sharedots/web-backend — Express + MongoDB auth, MFA, sessions, rooms API
│   ├── web-frontend/      # @sharedots/web-frontend — Next.js dashboard, Job Studio, landing & API proxy
│   ├── tui/               # @sharedots/tui — Ink/React interactive terminal UI
│   └── desktop/           # @sharedots/desktop — Tauri v2 + React tray companion app
├── packages/
│   ├── cli/               # @sharedots/cli — npm CLI (`sharedots` + bundled `sharedots-daemon`)
│   ├── sdk/               # sharedots — TypeScript/Node client SDK
│   ├── sdk-python/        # @sharedots/sdk-python — Python SDK + `@remote` decorator & runner
│   ├── protocol/          # @sharedots/protocol — Zod schemas, wire codec, routes, types
│   └── presets/           # @sharedots/presets — built-in job presets, scripts, default URLs
├── engines/               # @sharedots/engine-{python,wasm,container,gpu,ml}
├── crates/
│   └── sharedots-daemon/  # Rust background worker daemon + executors + telemetry
├── examples/              # Sample workloads (hello-compute, matrix, pytorch, tensorflow, wasm, etc.)
├── scripts/               # Parallel test runner, benchmarks (`scripts/bench/`), load simulators, e2e.sh
├── docs/                  # Deep-dive docs (`01_GETTING_STARTED.md` .. `23_ML_WORKSPACE_COLAB_KAGGLE.md`)
├── docker-compose.yml     # Containerized stack definition
├── Cargo.toml             # Rust workspace (`crates/sharedots-daemon`, `apps/desktop/src-tauri`)
├── package.json           # Root monorepo scripts
├── pnpm-workspace.yaml    # Workspace package globs
├── tsconfig.base.json     # Shared TypeScript config
└── vitest.workspace.ts    # Vitest workspace config
```

---

## 3. Applications (`apps/*`)

### `apps/coordinator` (`@sharedots/coordinator`, v0.1.0)
Central orchestration server (default port `4000`, configurable via `PORT`, `HOST`/`SHAREDOTS_HOST`, `SHAREDOTS_DATA_DIR`, `SHAREDOTS_API_KEY`, `SHAREDOTS_HEARTBEAT_TIMEOUT_MS=15000`).
- `src/index.ts` — CLI entrypoint reading env vars and starting `CoordinatorServer` with graceful SIGINT/SIGTERM shutdown.
- `src/server.ts` — Composes HTTP router, WebSocket server, SQLite store, room/job/worker/lease managers, and scheduler.
- `src/http/router.ts`, `src/http/responder.ts`, `src/http/routes/{rooms,workers,jobs,artifacts,system}.ts` — REST API endpoints for room lifecycle, worker registration/heartbeats, job submission/status/logs, artifact upload/download, and health/system info.
- `src/transport/ws-server.ts` — Real-time WebSocket stream for worker heartbeats, task dispatch, live job logs, and dashboard updates.
- `src/rooms/room-manager.ts` — Isolated compute room management and token validation.
- `src/workers/worker-registry.ts` — Tracks connected worker capabilities, CPU/RAM/GPU telemetry, and heartbeat expiry.
- `src/jobs/job-manager.ts`, `task-dispatcher.ts`, `lease-manager.ts`, `result-aggregator.ts`, `npy.ts`, `types.ts` — Job partitioning, task lease tracking/requeueing on worker failure, NumPy `.npy` handling, and result reduction.
- `src/scheduler/scheduler.ts`, `work-stealing-queue.ts` — Resource-aware task scheduling and work-stealing across idle nodes.
- `src/artifacts/artifact-store.ts` — File/blob storage with TTL cleanup (`SHAREDOTS_ARTIFACT_TTL_MS`, default 24h).
- `src/storage/sqlite.ts` — Local SQLite persistence under `.sharedots/coordinator`.

### `apps/web-backend` (`@sharedots/web-backend`, v1.0.0)
Express + MongoDB/Mongoose user account, auth, and hosted workspace backend.
- `src/index.ts` — Express app setup (CORS with `config.APP_ORIGIN`, `cookie-parser`, `passport.initialize()`, `trust proxy`), mounting `${BASE_PATH}/{auth,mfa,session,newsletter,rooms}`.
- `src/config/{app.config.ts,http.config.ts}` — Env-driven port, Mongo URI, JWT secrets, origins, and HTTP status constants.
- `src/database/database.ts` & `src/database/models/{user,session,verification,room,newsletter}.model.ts` — Mongoose connection and schemas.
- `src/modules/auth/*`, `src/modules/mfa/*`, `src/modules/session/*`, `src/modules/user/*`, `src/modules/workspace/workspace.routes.ts` — Registration, email verification, login/logout, TOTP MFA, JWT session management, newsletter, and persisted room records.
- `src/common/strategies/jwt.strategy.ts`, `src/common/utils/*`, `src/common/validators/*` — Passport JWT auth, bcrypt, Zod validators, error handling (`AppError`, `asyncHandler`, `errorHandler`).
- `src/mailers/{mailer,resendClient}.ts` & `src/mailers/templates/template.ts` — Transactional emails via Resend.

### `apps/web-frontend` (`@sharedots/web-frontend`, v0.1.0)
Next.js (App Router) web dashboard, marketing site, and local bridge API.
- **Note on isolation & Vercel:** Talks to `web-backend` and `coordinator` over HTTP/WS URLs at runtime, and depends on `@sharedots/protocol` (`workspace:*`) at build time. Binary installer downloads (`Remote-Dots` / `RemoteDots-AI`) are hosted in their respective GitHub Releases, not in this repo.
- `src/app/page.tsx`, `src/app/how-it-works/*`, `src/app/animated-explainer/*` — Landing & explainer pages.
- `src/app/(auth)/*` — `login`, `signin`, `signup`, `confirm-account`, `forgot-password`, `reset-password`, `verify-mfa`.
- `src/app/(main)/{home,sessions}/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/account/page.tsx` — Authenticated dashboard and room/session views.
- `src/app/api/coordinator/[...path]/route.ts` — Next.js API proxy forwarding requests to the coordinator.
- `src/app/api/local-daemon/route.ts`, `local-logs/route.ts`, `host-telemetry/route.ts` — Local daemon status/control and host telemetry endpoints.
- `src/app/api/install.{ps1,sh}/route.ts` — Dynamic install script endpoints.
- `src/features/*` — Feature modules: `overview`, `job-studio` (including `JobStudioPanel.tsx` using `LiveJobLog.line`), `workers`, `workspace`, `benchmarks`, `processes`, `logs`, `notifications`, `onboarding`, `quota`, `settings`, `account`, `dashboard`, `galaxy`, `help`, `landing`.
- `src/middleware.ts` — Auth/route protection middleware.

### `apps/tui` (`@sharedots/tui`, v0.1.7)
Ink (React for CLI) interactive terminal dashboard launched via `sharedots tui`.
- `src/index.tsx`, `src/app.tsx` — Entrypoint and top-level tab router.
- `src/components/tabs/{OnboardingView,ClusterView,JobStudioView,DaemonTunerView,LogStreamerView}.tsx` — 5 main views for room onboarding, live cluster/worker monitoring, interactive job submission, daemon resource limits, and log streaming.
- `src/components/common/{Header,Footer,Badge,CircuitLogo,Gauge,ProgressBar}.tsx` & `src/components/overlays/{ExitDialog,HelpOverlay}.tsx`.
- `src/context/{ClusterContext,DaemonContext,LogContext}.tsx` — Shared React state.
- `src/services/{cluster-client,daemon-process,dashboard-bridge,network,presets}.ts` — Coordinator polling/WS, daemon process lifecycle, and preset loading.

### `apps/desktop` (`@sharedots/desktop`, v0.1.0)
Lightweight Tauri v2 + React + Tailwind desktop tray companion app.
- `src/App.tsx` + `src/components/{StatusHeader,ResourceSliders,ActivityFeed,JoinModal}.tsx` — UI for joining rooms, tuning CPU/RAM limits, and viewing live activity.
- `src-tauri/src/{main.rs,commands.rs,supervisor.rs}` — Tauri backend spawning/supervising `sharedots-daemon` and exposing IPC commands to the React UI.

---

## 4. CLI (`packages/cli` — `@sharedots/cli` on npm)

- **npm package:** `@sharedots/cli` (workspace `package.json`: `0.1.24`; latest published npm `0.1.26` includes clean CLI + updated `sharedots-daemon.exe`).
- **Binaries (`package.json` `bin`):**
  - `sharedots` → `./dist/index.js`
  - `sharedots-daemon` → `./bin/sharedots-daemon.exe`
- **Commands (`src/index.ts`):**
  - `sharedots up` (`src/up-wizard.ts`) — Interactive onboarding wizard (create room or join mesh).
  - `sharedots join <CODE|URL>` (`src/commands/cluster.ts`) — Join a cluster room via invite code or coordinator URL.
  - `sharedots tui` — Launch `@sharedots/tui`.
  - `sharedots dashboard` — Open web dashboard control bridge in browser.
  - `sharedots run [script.py]` (`src/commands/job.ts`, `src/job-runner.ts`) — Partition and run a Python script across cluster workers.
  - `sharedots job run` / `sharedots job submit <spec>` (`src/runner/{interactive,submit,dashboard-bridge}.ts`) — Launch preset jobs or submit JSON job specs.
  - `sharedots bench` — Run distributed compute & matrix benchmarks.
  - `sharedots worker start|status|logs|stop|join <ROOM>|leave` (`src/commands/worker.ts`, `src/daemon-runner.ts`, `src/node-worker.ts`) — Manage local worker daemon (prefers `sharedots-daemon` Rust binary, with Node worker support).
  - `sharedots room create` — Create an isolated compute room with token.
- **Flags (`src/parser.ts`):** `--coordinator <url>`, `--room <room_id>`, `--token <secret>`, `--partitions <N>`, `--cpu-limit <N>`, `--memory-limit <MB>`, `--gpu`, `--foreground`, `--json`, `-v/--version`, `-h/--help`.

---

## 5. SDKs & Shared Packages (`packages/*`)

### `packages/sdk` (`sharedots` on npm, v0.1.3)
TypeScript/JavaScript client SDK for programmatic room & job orchestration.
- `src/index.ts` — Re-exports `Sharedots`, `Room`, `JobHandle`, `summarizeWorkers`, resource helpers, `TypedEventEmitter`, and `@sharedots/protocol` types.
- `src/client.ts` — `Sharedots` client (`createRoom`, `joinRoom`, HTTP/WS communication).
- `src/room.ts` — `Room` handle (`submitJob`, worker listing, events).
- `src/job.ts` — `JobHandle` for awaiting results, streaming logs, and progress snapshots.
- `src/worker.ts` & `src/resources.ts` — Worker summaries and memory/resource parsing (`parseMemoryBytes`, `formatBytes`, `normalizeResources`).
- `src/events.ts` — `TypedEventEmitter` for typed job log/progress events.

### `packages/sdk-python` (`@sharedots/sdk-python`)
Python SDK for distributed Python workloads and remote decorators.
- `sharedots/__init__.py` — Public package exports.
- `sharedots/client.py` & `sharedots/room.py` — Coordinator HTTP/WS client and room management.
- `sharedots/remote.py` & `sharedots/future.py` — `@remote` function decorator and async `Future` handles.
- `sharedots/runner.py` — Local/worker Python task execution and serialization harness.
- `sharedots/crypto.py` & `sharedots/exceptions.py` — Payload signing/encryption helpers and typed exceptions.

### `packages/protocol` (`@sharedots/protocol`, v0.1.4)
Single source of truth for wire schemas, REST routes, and TypeScript types.
- `src/schemas/{common,envelope,job,task,worker}.ts` & `src/schemas.ts` — Zod schemas for jobs, tasks, envelopes, workers, and resources.
- `src/messages.ts`, `src/codec.ts`, `src/routes.ts`, `src/types.ts` — Message union types, JSON/wire encoding, route constants.
- `src/invite.ts` — Room invite code encoding/decoding.
- `src/host-telemetry.ts` — Shared host telemetry schema/types.
- `src/generate-schema.ts` & `src/generate-fixtures.ts` — Generates JSON schemas and cross-language test fixtures (used by Rust/Python tests).

### `packages/presets` (`@sharedots/presets`, v0.1.0)
- `src/specs.ts`, `src/scripts.ts`, `src/runtime-paths.ts`, `src/dashboard-bridge.ts` — `DEFAULT_COORDINATOR_URL`, built-in benchmark/demo job specs, and bridge helpers shared across CLI, TUI, and dashboard.

---

## 6. Execution Engines (`engines/*`) & Rust Daemon (`crates/sharedots-daemon`)

### `engines/*`
Workspace packages (`@sharedots/engine-python`, `@sharedots/engine-wasm`, `@sharedots/engine-container`, `@sharedots/engine-gpu`, `@sharedots/engine-ml`) encapsulating runtime-specific execution adapters and tests.

### `crates/sharedots-daemon` (`sharedots-daemon` crate)
High-performance Rust worker daemon compiled to `sharedots-daemon.exe` (bundled into `@sharedots/cli` and `apps/desktop`).
- `src/main.rs` & `src/lib.rs` — CLI args, logging, and library exports.
- `src/supervisor.rs` & `src/daemon/{mod.rs,lifecycle.rs,task_runner.rs}` — Daemon lifecycle, heartbeat loop, and task execution orchestration.
- `src/executor/{mod.rs,python.rs,wasm.rs,container.rs,gpu.rs}` — Task sandboxes/executors.
- `src/hardware/mod.rs` & `src/monitoring/mod.rs` — CPU/RAM/GPU discovery and live telemetry.
  - **Windows specifics:** All child `Command::new` calls use `CREATE_NO_WINDOW` (`0x08000000`) to prevent console popups, and heavy PowerShell/`nvidia-smi` telemetry probes are throttled (30s) so 5s heartbeats stay fast via `sysinfo`.
- `src/networking/{mod.rs,artifacts.rs}` — Coordinator WS/HTTP client and artifact upload/download.
- `src/protocol/{mod.rs,messages.rs,envelope.rs,crypto.rs,serde_helpers.rs}` — Rust mirror of `@sharedots/protocol`.
- `src/scheduler/mod.rs` & `src/worker/mod.rs` — Local task queue and worker state.

---

## 7. Common Commands

> **Windows PowerShell 5.1 note:** Use `;` instead of `&&` when chaining commands.

```powershell
# Install JS/TS workspace dependencies
pnpm install

# Build & typecheck all JS/TS packages
pnpm run build
pnpm run typecheck

# Run tests
pnpm test                  # Fast parallel Vitest workspace suite (scripts/run-tests-parallel.mjs)
pnpm run test:workspace    # Full Vitest workspace run
pnpm run test:python       # Python SDK tests (pytest)
pnpm run test:rust         # Cargo workspace tests (sharedots-daemon + sharedots-desktop)
pnpm run test:all          # Workspace + Python + Rust

# Run individual apps
pnpm run coordinator:dev   # Start coordinator on :4000
pnpm run web-frontend:dev  # Start Next.js dashboard
pnpm --filter @sharedots/web-backend dev

# Build Rust daemon (Release)
cargo build --release --manifest-path Cargo.toml -p sharedots-daemon
```
