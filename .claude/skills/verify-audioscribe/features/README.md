# AudioScribe verification map

This directory is the maintained source for verifying AudioScribe's user-facing behavior. Read this index, then the feature file, before driving the app. `../SKILL.md` covers launch, doctor, the driver, evidence, and cleanup.

## Baseline preconditions

- A run launched with `scripts/launch.sh`, and `scripts/doctor.sh "$RUN_DIR"` exits 0.
- Fresh runs start unconfigured: no `config.json`, seeded prompts and chat suggestions only, no `Book` or `Job` rows.
- ABS fixture: library "Verify Books" with one 20 s book "Verify Book" by "Verify Author" (a sine tone, no speech).
- AI: fake Ollama listing `verify-model:latest`. It cannot generate text.
- Never drive an instance this run did not start.

## Driving conventions

- Run journeys through `drive.cjs` in dependency order: `login` → `setup-abs` → `setup-llm` → everything else.
- Prefer roles, labels, visible text, and ids that exist in the source. The LLM setup inputs share one `htmlFor`, so scope them by their card's description text.
- Toasts (sonner) are the app's save feedback. Wait for the toast text, then check the side effect on disk or in SQLite.

## Proof and skip reporting

- Capture the action and the resulting state: screenshots before and after, plus the side effect (`config.json`, SQLite row, ABS API).
- Name the journey and entry point with every artifact. `journeys.jsonl` does this.
- Report a feature as unverified when it needs text generation (fake Ollama) or the Python worker (not started), and name the missing piece. Do not report it as verified through a different path.

## Feature entry contract

Each feature file has an H1, one paragraph on the user-visible behavior, then exactly these H2s in order: `Sub-features`, `How to get to it (user POV)`, `Driving it with drive.cjs`, `Gotchas`.

## Features

- [Login](./login.md): session gate, bad and good credentials, first-run redirect. Journey: `login`. **Proven.**
- [Audiobookshelf setup](./audiobookshelf-setup.md): connect ABS by URL and API key. Journey: `setup-abs`. **Proven.**
- [AI model setup](./ai-model-setup.md): enable a provider and choose the default model. Journey: `setup-llm`. **Proven** (Ollama path only).
- [Library](./library.md): browse ABS books on `/home`. Journey: `library`. **Proven** (list only).
- [Book setup](./book-setup.md): queue transcription for a book. No journey yet.
