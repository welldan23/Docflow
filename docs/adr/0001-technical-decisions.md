# ADR 0001: Foundation technical decisions

Status: accepted (Phase 1)

| #   | Decision                                                               | Why                                                                                                           |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | pnpm workspaces, no Turborepo yet                                      | Only 4 packages; `pnpm -r` is enough. Add Turborepo when CI time justifies caching.                           |
| 2   | TypeScript 5.9 (not 7.x)                                               | `typescript-eslint` and `eslint-config-next` declare peer support `<6.1`. Revisit when tooling catches up.    |
| 3   | ESLint 9 (not 10)                                                      | `eslint-config-next` peer range; flat config is used either way.                                              |
| 4   | Zod 4 for validation                                                   | One schema language for env, HTTP input, and processor options.                                               |
| 5   | Internal packages exported as TS source                                | No build step per package. Web uses `transpilePackages`; worker bundles with tsup (`noExternal: @docflow/*`). |
| 6   | Docker Compose runs infra only in dev                                  | Fast host-side hot reload. App Dockerfiles belong to Phase 8 (deployment).                                    |
| 7   | Worker is a separate process, same repo                                | Long jobs must not block HTTP. No microservices; one codebase, shared types.                                  |
| 8   | Pino logger with redaction                                             | Structured JSON, low overhead, standard.                                                                      |
| 9   | Env validated lazily in web, eagerly via `instrumentation.ts` at start | `next build` does not need production secrets, but a misconfigured server refuses to start.                   |
| 10  | MinIO locally for S3                                                   | Same API as production object storage.                                                                        |

## Dependencies deferred to later phases

Prisma + `@prisma/client` (Phase 2), auth library (Phase 2), `@aws-sdk/client-s3` (Phase 4), `sharp`, `pdf-lib`, ffmpeg tooling (Phase 6), Playwright e2e (Phase 8).

## Known risks

- Next.js 16 / React 19 are recent; pin via lockfile and watch for peer-range changes.
- `minio/minio:latest` is unpinned for local convenience; pin a release tag before relying on it in CI.
