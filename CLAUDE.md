# AudioScribe

@AGENTS.md

A companion app for Audiobookshelf that uses AI for transcription, chat, and audiobook enhancement.

## Tech Stack

- **Framework**: Next.js 16 (App Router, React 19, Turbopack)
- **Styling**: Tailwind CSS 4 + shadcn/ui (`radix-maia` style, lucide icons, Figtree font)
- **Database**: SQLite via Prisma 8 (`@prisma/orm-sqlite`, release candidate; driver is Node's built-in `node:sqlite`)
- **Job Queue**: Python worker polling SQLite jobs table
- **AI**: Vercel AI SDK with Anthropic, OpenAI, Google, xAI, Ollama
- **Vector DB**: ChromaDB
- **ASR**: faster-whisper (Python)
- **TTS**: Piper TTS

## Commands

```sh
make dev          # Run locally (Next.js + Python worker + ChromaDB)
make build        # Docker build
make run          # Docker build + run
make stop         # Stop container
make logs         # Tail container logs
make push         # Multi-arch push to Docker Hub

pnpm dev          # Next.js dev server only
pnpm dev:all      # Next.js + Python worker + ChromaDB (concurrently)
python3 -m scripts.worker  # Run Python worker standalone

pnpm db:generate  # Emit prisma/contract.json + contract.d.ts from prisma/contract.prisma
pnpm db:push      # Bring the database schema up to the contract (prisma db update)
pnpm db:verify    # Check the database matches the contract
pnpm db:seed      # Seed chat suggestions and prompts
pnpm db:upgrade-prisma7  # One-time conversion of a database created by Prisma 7 (no-op otherwise)
```

## Project Structure

```
src/
  app/            # Next.js App Router (pages, API routes, server actions)
  components/     # React components (ui/, ai-elements/, player/, navigation/)
  ai/             # AI provider abstractions
  lib/            # Utilities (prisma, session, config, audiobookshelf API)
  stores/         # Zustand state
  prompts/        # AI system prompts
  hooks/          # React hooks
.conductor/       # Conductor workspace scripts (setup, run, archive)
scripts/          # Python worker (worker.py, lib/)
  lib/            # Worker modules (audio.py, chunk.py, transcribe.py, vectorize.py, download.py, db.py, config.py)
prisma/           # Prisma 8 contract (contract.prisma + emitted contract.json/.d.ts), seed
```

## Architecture

Single Next.js app with colocated frontend and backend. A Python worker runs as a separate process, polling the SQLite jobs table for work and processing audiobook transcription, chunking, and vectorization. In production Docker, a process manager runs three processes: Next.js server, Python worker, and ChromaDB.

## Conventions

- Package manager: **pnpm** (not npm/yarn)
- TypeScript 7 (native) for the app/`next build`; `.pnpmfile.cjs` gives the ESLint toolchain (typescript-eslint, eslint-config-next) a private TS 6 because typescript-eslint doesn't support TS 7.0 yet. Remove the shim once it does.
- Prisma 8: query with `db.orm.<Model>` from `@/lib/prisma`; client components import row types and enum values from `@/lib/db-types`. After editing `prisma/contract.prisma`, run `pnpm db:generate` and commit the emitted files. Table/index names are mapped to the Prisma 7 names because the Python worker uses them directly; it writes timestamps as ISO 8601 UTC (`strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`) to match.
- Docker: single `Dockerfile` at root, no docker-compose. Use `Makefile` targets.
- Conductor workspaces: scripts in `.conductor/` (env.sh, setup.sh, run.sh, archive.sh)
- shadcn: add or update components with `pnpm exec shadcn add <name>`; `components.json` pins the maia style. Load the `shadcn` skill for any UI work. The shadcn MCP server is configured in `.mcp.json`.
- Agent skills in `.claude/skills/` come from `npx skills` and are pinned in `skills-lock.json`. Refresh them with `npx skills update -p`; restore with `npx skills install`.
