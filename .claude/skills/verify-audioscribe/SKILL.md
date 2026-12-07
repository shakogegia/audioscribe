---
name: verify-audioscribe
description: Launch an isolated AudioScribe web app (next dev + throwaway Audiobookshelf + fake Ollama), drive it in a real browser with Playwright, and capture evidence (screenshots, trace, journey log, server log). Use to prove a change to AudioScribe's UI, server actions, setup flow, or Audiobookshelf integration works the way a user sees it, not just that it compiles.
---

# Verify AudioScribe

AudioScribe is a Next.js web UI behind an email/password login. Every book feature reads from an Audiobookshelf (ABS) server, and the main pages refuse to render until ABS and an AI model are configured. This skill gives you a private instance of all three, drives it like a user, and keeps the proof.

All helpers live in `.claude/skills/verify-audioscribe/scripts/`. Run them from anywhere.

## What a run is

One run = one `RUN_DIR` (default `${TMPDIR:-/tmp}/verify-audioscribe/<run-id>`, override the parent with `VERIFY_ROOT`). It holds:

| Path | What |
| --- | --- |
| `run.env` | Ports, URLs, PIDs, credentials for this run (deleted at cleanup) |
| `data/` | The app's `DATA_DIR`: `config.json`, `sqlite/store.db` (deleted at cleanup) |
| `library/` | The fixture audiobook ABS scans (deleted at cleanup) |
| `evidence/` | Proof. **Survives cleanup.** |

Each run picks free ports, so runs never collide with each other or with your own `pnpm dev`. Two runs side by side are fine.

## Launch

```sh
S=.claude/skills/verify-audioscribe/scripts
RUN_DIR=$($S/launch.sh | tail -1)     # optional arg: a run id
```

From an empty data dir it:

1. Starts `ghcr.io/advplyr/audiobookshelf:2.38.0` as container `verify-audioscribe-abs-<run-id>` (label `verify-audioscribe`), creates root user, library "Verify Books", scans a generated 20 s WAV book "Verify Book" by "Verify Author", and mints an API key.
2. Starts `fake-ollama.py`, which serves only `GET /api/tags` with one model, `verify-model:latest`.
3. Runs the same DB steps as `entrypoint.sh`: `scripts/upgrade-prisma7-db.mjs`, `prisma db update --no-advance-ref --no-interactive`, `scripts/seed.mjs` (4 prompts, 8 chat suggestions).
4. Starts `next dev -p <free port> -H 127.0.0.1` in its own process group.

Ready = it prints `ready: <APP_URL>` after `/login` actually renders "Login to your account" (first compile included). Takes ~10 s warm, longer on the first image pull.

Login: `verify@audioscribe.test` / `verify-pass` (in `run.env` as `AUTH_EMAIL`/`AUTH_PASSWORD`).

Requires: Docker, Python 3, `node_modules` installed (`npx -y pnpm@10.29.3 install` if `pnpm` isn't on PATH), and a global Playwright with Chromium (`npm i -g playwright && playwright install chromium`).

**Real ABS (opt-in).** To test against a real server (real speech for transcription, real covers), export `ABS_URL` and `ABS_API_KEY` before `launch.sh`; no container starts. Use a dedicated ABS user with only Can Download + Can Update, because AudioScribe writes bookmarks and listening sessions to ABS. Never write the URL or key into the repo. In this mode the `library` journey asserts against whatever book ABS lists newest.

## Doctor

```sh
$S/doctor.sh "$RUN_DIR"
```

Read-only. Checks: our `next` process group is alive and runs from this repo, the app port belongs to that group, `/login` renders, the DB has seeded prompts, ABS answers with our key, fake Ollama lists `verify-model`, the ABS container is running. Exit 0 = worth driving. Run it first whenever anything looks off.

## Drive

```sh
NODE_PATH="$(npm root -g)" node $S/drive.cjs "$RUN_DIR" login setup-abs setup-llm library
```

Journeys run in the order given in one browser context, so the login session carries over. Each prints `PASS`/`FAIL`; the first failure stops the run, screenshots `<journey>-FAILED.png`, and exits 1. Order matters on a fresh run: `login` → `setup-abs` → `setup-llm` → anything under `/home`, `/book`, `/favorites`, `/processed`, `/processing`. The `(main)` layout redirects to `/settings/audiobookshelf` or `/settings/llm` until both are configured.

| Journey | Proves |
| --- | --- |
| `login` | `/` redirects to `/login`; wrong password shows "Invalid email or password."; right one sets an httpOnly `session` cookie and lands on `/settings/audiobookshelf` |
| `setup-abs` | The ABS form (`#url`, `#apiKey`, "Save") writes both values into `DATA_DIR/config.json` |
| `setup-llm` | Enabling Ollama + Base URL + "Save Configuration" writes `config.json`; choosing `verify-model:latest` writes `Setting(ai.model)` in SQLite |
| `library` | `/home` lists the newest book from the ABS library, matched by title fetched from the ABS API |

To add a journey, add a function to `JOURNEYS` in `drive.cjs`. Use `getByRole`/`getByLabel`/`getByText` or ids that exist in the source, check side effects with `until(...)` against files or the DB, and call `shot(page, name)` at each state worth proving. The feature map (`features/`) says what each journey should cover.

## Evidence

Everything lands in `$RUN_DIR/evidence/`:

- `journeys.jsonl`: one line per journey start/end, assertion, screenshot, landed URL, browser console error, and page error.
- `<journey>-NN-<state>.png`: full-page screenshots.
- `trace.zip`: Playwright trace (`npx playwright show-trace trace.zip`). Deleted at cleanup in real-ABS mode because it records the typed key.
- After cleanup: `next.log` (key scrubbed), `db-init.log`, `config.redacted.json`, `run.env.redacted`.

Proof standards:

- Drive the real user path: the form, the button, the redirect. Never call a server action, write `config.json`, or insert DB rows to skip a step under test.
- Capture the action and the resulting state, not just the final screen.
- Check side effects next to what's visible: `config.json` contents, SQLite rows, ABS state via its API.
- The fake Ollama only exists to pass the "a model is configured" gate. Anything that generates text (chat, summaries, bookmark titles, "previously on", iOS endpoints) is **not** proven by a run that uses it. Say so, or use a real provider.
- Transcription, chunking, and vectorizing run in the Python worker (`python3 -m scripts.worker`), which this skill does not start. Locally it needs `faster-whisper` and `chromadb`, which this machine may lack (`pip install -r scripts/requirements.txt`). The Docker image (`make build`) has them. A run without the worker proves only that a job was queued (`Job` rows with `status = 'Pending'`), not that it ran.

## Cleanup

```sh
$S/cleanup.sh "$RUN_DIR"
```

It copies logs into `evidence/` (scrubbing the API key), kills only the process groups this run started (and only if they still run from this repo), removes this run's ABS container, deletes `AGENTS.md` only if this run's `next dev` created it, then removes `data/`, `library/`, and `run.env`. It is idempotent. `evidence/` is kept. Run it after every attempt, failed ones too.

Never `pkill next` or `docker rm` by name pattern. To find strays from crashed runs: `docker ps -a --filter label=verify-audioscribe`.

## Gotchas

- `next dev` generates `AGENTS.md` in the repo root on start. `main` tracks it, so normally nothing changes; on a branch without it, cleanup removes the one this run created.
- Server-action redirects are client navigations: wait with `page.waitForURL(..., { waitUntil: "commit" })`, not the default `load`.
- Next's dev overlay shows "1 Issue" on `/login`; the browser console logs a hydration-mismatch warning there at the same time. It predates this skill, and `drive.cjs` records it as a `console` line, not a failure.
- From reading `home.tsx` (not observed): `/home` with zero ABS libraries would throw on `libraries[0].id`. The fixture always has one library.
