# DOCFLOW

Free-first, AI-powered tools for documents, images and audio. See [docs/architecture.md](docs/architecture.md).

```bash
cp .env.example .env && pnpm install && pnpm infra:up
pnpm dev:web      # http://localhost:3000
pnpm dev:worker
pnpm check        # format + typecheck + lint + test + build
```
