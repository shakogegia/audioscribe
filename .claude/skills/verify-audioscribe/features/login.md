# Login

Every page except `/login` requires a session. A user signs in with the single email and password set in `AUTH_EMAIL`/`AUTH_PASSWORD`. A first-time user is then sent to the first setup step that's missing.

## Sub-features

- `login-gate`: anonymous page requests redirect to `/login`; anonymous `/api/*` requests get 401 JSON.
- `login-reject`: wrong credentials show "Invalid email or password.".
- `login-accept`: right credentials set an httpOnly `session` cookie (7-day JWT).
- `login-route`: after sign-in, go to `/settings/audiobookshelf` if ABS is unset, else `/settings/llm` if no provider is enabled, else `/home`.
- `login-bounce`: a signed-in user visiting `/login` is sent to `/`.

## How to get to it (user POV)

- Open any URL of the app while signed out.
- Open `/login` directly.

## Driving it with drive.cjs

Preconditions: a fresh run (no `config.json`).

- **Gate.** Visit `/`. The URL becomes `/login` and the page shows "Login to your account".
- **Reject.** Fill the Email and Password labels with a wrong password and click "Sign in". The alert "Invalid email or password." appears.
- **Accept.** Retype the email, fill the right password, and click "Sign in". The URL leaves `/login`, and the context has an httpOnly `session` cookie.
- **Route.** On a fresh run the landing path is `/settings/audiobookshelf`. It's recorded as `landed` in `journeys.jsonl`.
- **Proof.** `login-01-form.png`, `login-02-rejected.png`, `login-03-landed.png`, plus the assertions in `journeys.jsonl`.
- Not yet driven: `login-bounce`, and the 401 on `/api/*`. For the 401, `curl -s $APP_URL/api/settings` returns `{"error":"Unauthorized"}`.

## Gotchas

- React 19 resets the form after a failed action, so the email field comes back empty. A journey that only retypes the password submits an empty email.
- The redirect after sign-in is a client navigation: wait with `waitUntil: "commit"`.
- Requests carrying a `?secret=` query parameter skip the session check entirely (see `src/proxy.ts`). Only `SECRET_KEY` makes them pass, and launch doesn't set it, so such requests get 401.
