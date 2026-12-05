# Book setup

A user starts processing a book: AudioScribe records the book and queues jobs (Download, PrepareAudio, then Transcribe per chunk, created later), which the Python worker runs. Progress shows on `/processing`, and finished books move to `/processed` ("Ready") with an "Open" button.

## Sub-features

- `setup-start`: the "Setup" button on a book opens the "Setup book" dialog, and confirming posts `/api/book/<id>/setup`, which shows the toast "Setup started".
- `setup-queue`: a `Book` row and `Job` rows (`Download`, `PrepareAudio`) with `status = 'Pending'`.
- `setup-run`: the worker takes jobs through to `Completed`, and the book appears under Ready.
- `setup-import`: the dialog's Import tab loads a transcript JSON exported from the same book.

## How to get to it (user POV)

- The "Setup" button on a book row on `/home`, `/favorites`, or `/processing`.

## Driving it with drive.cjs

No journey yet. When adding one:

Preconditions: signed in, setup complete, and the fixture book listed.

- **Open dialog.** Click "Setup" on the "Verify Book" row. A dialog titled "Setup book" opens.
- **Confirm.** Click the dialog's confirm button. The toast "Setup started" appears.
- **Side effect.** SQLite has a `Book` row with the ABS item id and `Job` rows for it with `status = 'Pending'`. That proves `setup-queue` only.
- `setup-run` needs the Python worker, which this skill doesn't start. Start it against the run's env (`set -a; source "$RUN_DIR/run.env"; python3 -m scripts.worker`) on a machine with `scripts/requirements.txt` installed, or use the Docker image. Then wait for every `Job` row for the book to reach `Completed`.

## Gotchas

- The fixture is a sine tone. Transcription completes with no speech segments, so use real-ABS mode to judge transcript quality.
- Without the worker, `Job` rows stay `Pending` forever. That isn't a failure of the setup button.
- Transcribe jobs only appear after PrepareAudio runs, so counting them right after setup gives 0.
