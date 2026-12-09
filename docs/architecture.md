# DOCFLOW Architecture

## Style: modular monolith + asynchronous workers

One repository, two deployable processes, one shared domain library.

```
            ┌────────────────────┐      enqueue       ┌───────────────────┐
 Browser ──▶│  apps/web (Next.js)│ ─────────────────▶ │  Redis (BullMQ)   │
            │  UI + HTTP routes  │                    └─────────┬─────────┘
            └──────┬─────────────┘                              │ consume
                   │ presigned URLs                    ┌────────▼──────────┐
                   ▼                                   │ apps/worker       │
            ┌──────────────┐ ◀──────────────────────── │ runs Processors   │
            │ S3 / MinIO   │    read inputs/write out  └────────┬──────────┘
            └──────────────┘                                    │ vendor calls
                   PostgreSQL (Prisma, Phase 2) ◀── state       ▼ via Provider<…>
```

## Workspace layout

| Path              | Role                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `apps/web`        | Next.js App Router. HTTP routes are thin: parse → call a core function → format response.        |
| `apps/worker`     | Node process consuming the BullMQ queue and running registered `Processor`s.                     |
| `packages/core`   | Framework-free domain code: tool IDs, `Processor`/`Provider` interfaces, errors, logger, health. |
| `packages/config` | Zod-validated environment schemas (`serverEnvSchema`, `workerEnvSchema`).                        |

Dependency direction: `apps/*` → `packages/*`. Packages never import from apps. `core` does not import `config`.

## Key interfaces (in `@docflow/core`)

- **`Processor<TOptions>`**: one per tool. Declares `tool`, a zod `optionsSchema`, and `process()`. The worker only knows this interface.
- **`ProcessorRegistry` + `runProcessor`**: lookup, option validation, execution. Invalid options fail with `VALIDATION_ERROR` before any work happens.
- **`Provider<Req, Res>`**: abstraction over external vendors (OCR, transcription, translation, background removal). Tools depend on this, never on a vendor SDK.
- **`AppError` / `toErrorResponse`**: expected errors carry a code and HTTP status; unexpected ones become a generic 500 with no internals leaked.
- **`StoredFileRef`**: files are passed around as storage keys, never as raw bytes or public URLs.

## Security baseline (Phase 1)

- Env validation fails fast at startup and names bad variables **without printing their values**.
- Logger redacts `password`, `token`, `authorization`, `apiKey`, `secret` fields and auth/cookie headers.
- Security headers set in `next.config.ts` (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`); `X-Powered-By` disabled.
- Provider API keys and S3 credentials exist only in server/worker env; no `NEXT_PUBLIC_` secrets.
- Rate limiting, upload validation, and auth land in Phases 2 and 4 (env knobs `RATE_LIMIT_PER_MINUTE`, `MAX_UPLOAD_MB` are already validated).

## Local development

```bash
cp .env.example .env
pnpm install
pnpm infra:up        # postgres, redis, minio (+ bucket)
pnpm dev:web         # http://localhost:3000  (health: /api/health)
pnpm dev:worker
pnpm check           # format, typecheck, lint, test, build
```

## Out of scope for Phase 1

Database schema, auth, storage client, upload endpoints, real tools, admin. No payment code exists or is planned for the MVP foundation.
