# Audiobookshelf setup

A user connects AudioScribe to their Audiobookshelf server by entering its URL and an API key. The values are saved to `DATA_DIR/config.json`, which the web app and the Python worker both read.

## Sub-features

- `abs-save`: the "Audiobookshelf Server" form saves `url` and `apiKey`.
- `abs-prefill`: reopening the page shows the saved values.
- `abs-gate`: until both values are set, every `(main)` page redirects here.

## How to get to it (user POV)

- Automatically after the first sign-in.
- "Audiobookshelf" in the settings dialog sidebar, at `/settings/audiobookshelf`.

## Driving it with drive.cjs

Preconditions: signed in (`login` ran in the same invocation).

- **Fill.** Fill `#url` with `ABS_URL` and `#apiKey` with `ABS_API_KEY` from `run.env`. Proof: `setup-abs-01-filled.png` (the key field is a password input, so it's masked).
- **Save.** Click "Save". The toast "Configuration saved" appears. Proof: `setup-abs-02-saved.png`.
- **Side effect.** `config.json` has `audiobookshelf.url` and `audiobookshelf.apiKey` equal to the values typed. After cleanup, `config.redacted.json` keeps the URL and masks the key.
- Not yet driven: `abs-prefill`.

## Gotchas

- Saving doesn't check that the server or key works. A wrong key fails later, on `/home`. Prove the connection with the `library` journey, not with this toast.
- The key needs Can Download and Can Update on the ABS side. The fixture's root key has both.
