#!/usr/bin/env bash
# Start an isolated AudioScribe (next dev) plus a throwaway Audiobookshelf, from an empty data dir.
# Usage: launch.sh [RUN_ID]          -> prints RUN_DIR on the last line
# Opt-in real ABS: export ABS_URL=... ABS_API_KEY=... before launching (no container is started).
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(git -C "$SKILL_DIR" rev-parse --show-toplevel)"
RUN_ID="${1:-$(date +%Y%m%d-%H%M%S)-$$}"
RUN_DIR="${VERIFY_ROOT:-${TMPDIR:-/tmp}/verify-audioscribe}/$RUN_ID"
ABS_IMAGE="ghcr.io/advplyr/audiobookshelf:2.38.0"

[ -e "$RUN_DIR" ] && { echo "RUN_DIR $RUN_DIR already exists" >&2; exit 1; }
[ -x "$REPO/node_modules/.bin/next" ] || { echo "node_modules missing: run 'npx -y pnpm@10.29.3 install' in $REPO" >&2; exit 1; }
mkdir -p "$RUN_DIR"/{data/sqlite,data/chunks,evidence,library}

free_port() { python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])'; }
APP_PORT="$(free_port)"
ENV_FILE="$RUN_DIR/run.env"
put() { printf '%s=%q\n' "$1" "$2" >> "$ENV_FILE"; }

put RUN_DIR "$RUN_DIR"
put REPO "$REPO"
put APP_PORT "$APP_PORT"
put APP_URL "http://127.0.0.1:$APP_PORT"
put DATA_DIR "$RUN_DIR/data"
put DATABASE_URL "file:$RUN_DIR/data/sqlite/store.db"
put SESSION_SECRET "verify-$(python3 -c 'import secrets; print(secrets.token_hex(16))')"
put AUTH_EMAIL "verify@audioscribe.test"
put AUTH_PASSWORD "verify-pass"
put CHROMA_HOST "127.0.0.1"
put CHROMA_PORT "8000"
[ -e "$REPO/AGENTS.md" ] && put CREATED_AGENTS_MD 0 || put CREATED_AGENTS_MD 1

# --- Audiobookshelf -------------------------------------------------------
if [ -n "${ABS_URL:-}" ] && [ -n "${ABS_API_KEY:-}" ]; then
  put ABS_MODE real
  put ABS_URL "$ABS_URL"
  put ABS_API_KEY "$ABS_API_KEY"
else
  ABS_PORT="$(free_port)"
  ABS_CONTAINER="verify-audioscribe-abs-$RUN_ID"
  BOOK_DIR="$RUN_DIR/library/Verify Author/Verify Book"
  mkdir -p "$BOOK_DIR"
  python3 - "$BOOK_DIR/Verify Book.wav" <<'EOF'
import math, struct, sys, wave
w = wave.open(sys.argv[1], "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
w.writeframes(b"".join(struct.pack("<h", int(8000 * math.sin(2 * math.pi * 440 * i / 16000))) for i in range(16000 * 20)))
w.close()
EOF
  put ABS_MODE container
  put ABS_CONTAINER "$ABS_CONTAINER"
  put ABS_URL "http://127.0.0.1:$ABS_PORT"
  docker run -d --name "$ABS_CONTAINER" --label verify-audioscribe="$RUN_ID" \
    -p "127.0.0.1:$ABS_PORT:80" -v "$RUN_DIR/library:/audiobooks:ro" "$ABS_IMAGE" > /dev/null
  B="http://127.0.0.1:$ABS_PORT"
  for _ in $(seq 60); do curl -sf "$B/ping" > /dev/null && break; sleep 1; done
  curl -sf -X POST "$B/init" -H 'content-type: application/json' \
    -d '{"newRoot":{"username":"root","password":"verify-pass"}}' > /dev/null
  TOK="$(curl -sf -X POST "$B/login" -H 'content-type: application/json' \
    -d '{"username":"root","password":"verify-pass"}' |
    python3 -c 'import json,sys; u=json.load(sys.stdin)["user"]; print(u.get("accessToken") or u["token"])')"
  H=(-H "Authorization: Bearer $TOK" -H 'content-type: application/json')
  USER_ID="$(curl -sf "$B/api/me" "${H[@]}" | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')"
  LIB_ID="$(curl -sf -X POST "$B/api/libraries" "${H[@]}" \
    -d '{"name":"Verify Books","folders":[{"fullPath":"/audiobooks"}],"mediaType":"book"}' |
    python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')"
  curl -sf -X POST "$B/api/libraries/$LIB_ID/scan" "${H[@]}" > /dev/null
  ITEM_ID=""
  for _ in $(seq 30); do
    ITEM_ID="$(curl -sf "$B/api/libraries/$LIB_ID/items" "${H[@]}" |
      python3 -c 'import json,sys; r=json.load(sys.stdin)["results"]; print(r[0]["id"] if r else "")')"
    [ -n "$ITEM_ID" ] && break; sleep 1
  done
  [ -n "$ITEM_ID" ] || { echo "ABS scan never produced the fixture book" >&2; exit 1; }
  API_KEY="$(curl -sf -X POST "$B/api/api-keys" "${H[@]}" \
    -d "{\"name\":\"audioscribe-verify\",\"userId\":\"$USER_ID\",\"isActive\":true,\"expiresIn\":0}" |
    python3 -c 'import json,sys; print(json.load(sys.stdin)["apiKey"]["apiKey"])')"
  put ABS_API_KEY "$API_KEY"
  put ABS_LIBRARY_ID "$LIB_ID"
  put ABS_ITEM_ID "$ITEM_ID"
  put ABS_ITEM_TITLE "Verify Book"
fi

# --- Fake Ollama (model list only), in its own process group -------------------
OLLAMA_PORT="$(free_port)"
setsid python3 "$SKILL_DIR/scripts/fake-ollama.py" "$OLLAMA_PORT" > "$RUN_DIR/fake-ollama.log" 2>&1 < /dev/null &
put OLLAMA_PGID "$!"
put OLLAMA_URL "http://127.0.0.1:$OLLAMA_PORT"

# --- Database: same steps as entrypoint.sh, against the run's own file ----------
set -a; source "$ENV_FILE"; set +a
cd "$REPO"
{
  node scripts/upgrade-prisma7-db.mjs
  node_modules/.bin/prisma db update --no-advance-ref --no-interactive
  node scripts/seed.mjs
} > "$RUN_DIR/db-init.log" 2>&1 || { echo "DB init failed, see $RUN_DIR/db-init.log" >&2; exit 1; }

# --- Next dev in its own process group ------------------------------------
setsid node_modules/.bin/next dev -p "$APP_PORT" -H 127.0.0.1 > "$RUN_DIR/next.log" 2>&1 < /dev/null &
put NEXT_PGID "$!"

# Ready = the login page renders (first compile included), not just "port open".
for _ in $(seq 120); do
  curl -sf "$APP_URL/login" 2>/dev/null | grep -q "Login to your account" && { echo "ready: $APP_URL"; echo "$RUN_DIR"; exit 0; }
  sleep 1
done
echo "app never rendered /login; see $RUN_DIR/next.log" >&2
exit 1
