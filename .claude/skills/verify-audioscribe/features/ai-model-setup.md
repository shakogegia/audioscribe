# AI model setup

A user enables at least one AI provider (Gemini or Ollama in the UI) and chooses a default model, which chat, summaries, bookmarks, and the iOS shortcuts use. Provider settings go to `config.json`, and the model goes to the `Setting` row `ai.model`.

## Sub-features

- `llm-enable`: the provider switch plus key or base URL, saved with "Save Configuration".
- `llm-model`: the "Default Model" dropdown lists the enabled providers' models; choosing one saves immediately.
- `llm-gate`: with no enabled provider or no `ai.model`, every `(main)` page redirects here.

## How to get to it (user POV)

- Automatically after ABS setup, the first time a user opens a main page.
- "AI Providers" in the settings dialog sidebar, at `/settings/llm`.

## Driving it with drive.cjs

Preconditions: signed in, with ABS configured.

- **Enable Ollama.** In the card whose text includes "Free and private access to local LLMs", click the switch and fill the input with placeholder `http://localhost:11434` with `OLLAMA_URL`. Click "Save Configuration".
- **Side effect.** `config.json` has `aiProviders.ollama.enabled: true` and `baseUrl` equal to `OLLAMA_URL`.
- **Choose model.** Reload, open the combobox, and pick `verify-model:latest`. The toast "Default model saved" appears. Proof: `setup-llm-01-saved.png`.
- **Side effect.** SQLite `Setting` has `key = 'ai.model'` and `value = 'verify-model:latest'`.
- Not yet driven: the Gemini path. It needs a real Google AI key.

## Gotchas

- Both cards' inputs share the label `htmlFor="openai-api-key"`, so `getByLabel` is ambiguous. Scope by card text and placeholder instead.
- The model list only fills in after saving the provider. The journey reloads before opening the dropdown.
- The fake Ollama only answers `/api/tags`. Anything that generates text fails against it, and that's expected.
- While `/settings/llm` is open, the page keeps requesting `/api/llm` and `/api/settings` every few seconds (seen in `next.log`). It may be intended polling. Check before treating it as a bug.
