# Library

`/home` lists the books in an Audiobookshelf library, with a library picker, sort, search, pagination, and a "Continue Listening" row. Each book shows title, author, and duration, plus "Open" once it's processed or "Setup" before that.

## Sub-features

- `library-list`: books from the selected ABS library, newest added first.
- `library-switch`: the library select (`?libraryId=`).
- `library-sort`: the sort select ("Added (Newest)" and others, `?sort=`).
- `library-search`: the "Search books..." input (`?q=`).
- `library-continue`: the "Continue Listening" row from ABS's personalized shelves.
- Tabs: Home, Favorites, Ready (`/processed`), Processing (`/processing`).

## How to get to it (user POV)

- Sign in once setup is complete (it lands on `/home`).
- The Home icon in the top-right toolbar.
- The "Home" tab.

## Driving it with drive.cjs

Preconditions: signed in, with ABS and the AI model configured.

- **List.** Fetch the newest item of the first ABS library from the ABS API (`/api/libraries/<id>/items?sort=addedAt&desc=1`). Visit `/home?libraryId=<id>`. That title is visible. On the fixture: "Verify Book", "Verify Author", "0h 0m 20s", and a "Setup" button. Proof: `library-01-home.png`.
- Not yet driven: switch, sort, search, Continue Listening (the fixture has no listening progress), and the other tabs.

## Gotchas

- `/home` returns 307 to `/settings/llm` (or `/settings/audiobookshelf`) when setup is incomplete. A `waitFor` on the book title then just times out, so look at the `-FAILED.png` screenshot first.
- Fixture covers stay a spinner: the generated WAV has no cover art.
- In real-ABS mode the newest book is whatever you added last, so the assertion follows the ABS API, not a fixed title.
